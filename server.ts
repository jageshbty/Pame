import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { FunctionDeclaration, GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata & speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const PAME_TOOLS: FunctionDeclaration[] = [
  {
    name: "toggleFlashlight",
    description: "Turn the device flashlight on or off, or check its current status.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "Must be 'on', 'off', or 'status'.",
        },
      },
      required: ["action"],
    },
  },
  {
    name: "controlMusic",
    description: "Control music playback on the device (play, pause, next, previous, or open player).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description: "One of: 'play', 'pause', 'next', 'previous', 'open'.",
        },
      },
      required: ["command"],
    },
  },
  {
    name: "searchYouTube",
    description: "Open YouTube or search for a video query on YouTube.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "Search keywords for YouTube, or empty string to just open YouTube.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "openApp",
    description: "Open a supported application shortcut such as YouTube, Instagram, Calculator, Music Player, or WhatsApp.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: {
          type: Type.STRING,
          description: "App name e.g. 'youtube', 'instagram', 'calculator', 'music', 'whatsapp'.",
        },
      },
      required: ["appName"],
    },
  },
  {
    name: "createReminder",
    description: "Schedule a local reminder with a title and time.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: "What to remind the user about.",
        },
        timeLabel: {
          type: Type.STRING,
          description: "Human-readable time or ISO timestamp, e.g. 'in 15 minutes' or '07:30 AM'.",
        },
        minutesFromNow: {
          type: Type.NUMBER,
          description: "Approximate minutes from now to schedule the alert (minimum 1).",
        },
      },
      required: ["title", "timeLabel"],
    },
  },
  {
    name: "createTimer",
    description: "Start a local countdown timer for a specified number of seconds.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        label: {
          type: Type.STRING,
          description: "Short label for the timer.",
        },
        durationSeconds: {
          type: Type.NUMBER,
          description: "Duration in seconds.",
        },
      },
      required: ["label", "durationSeconds"],
    },
  },
  {
    name: "createAlarm",
    description: "Set a local alarm for a specific HH:MM 24-hour time.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        time24: {
          type: Type.STRING,
          description: "Time in HH:MM 24-hour format, e.g. '06:30'.",
        },
        label: {
          type: Type.STRING,
          description: "Alarm label.",
        },
      },
      required: ["time24"],
    },
  },
  {
    name: "switchLanguage",
    description: "Switch PAME's active conversation language when the user asks to speak in another supported language.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        languageCode: {
          type: Type.STRING,
          description: "One of: 'en' (English), 'hi' (Hindi), 'hinglish' (Hinglish), 'as' (Assamese), 'brx' (Bodo), 'ja' (Japanese).",
        },
      },
      required: ["languageCode"],
    },
  },
  {
    name: "prepareContactAction",
    description: "Prepare a phone call, WhatsApp message, or email. Always requires explicit user confirmation before launching.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        channel: {
          type: Type.STRING,
          description: "One of: 'call', 'whatsapp', 'email'.",
        },
        recipientName: {
          type: Type.STRING,
          description: "Contact name or address.",
        },
        messageOrBody: {
          type: Type.STRING,
          description: "Prefilled message body for WhatsApp or email.",
        },
        subject: {
          type: Type.STRING,
          description: "Optional email subject.",
        },
      },
      required: ["channel", "recipientName"],
    },
  },
  {
    name: "getDeviceDiagnostics",
    description: "Read current device battery percentage, charging state, and internet connectivity status.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        focus: {
          type: Type.STRING,
          description: "One of: 'battery', 'network', 'all'.",
        },
      },
      required: ["focus"],
    },
  },
  {
    name: "saveMemoryNote",
    description: "Propose saving an important user preference or project fact to PAME's long-term memory.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        fact: {
          type: Type.STRING,
          description: "Concise fact or preference to remember.",
        },
      },
      required: ["fact"],
    },
  },
];

interface ChatRequestBody {
  messages: Array<{ role: "user" | "model"; text: string }>;
  personality?: {
    id: string;
    name: string;
    description: string;
    intensity: number;
    customTone?: string;
  };
  language?: string;
  ownerVerified?: boolean;
  memories?: string[];
  deviceContext?: {
    batteryPct?: number | null;
    isCharging?: boolean | null;
    online?: boolean;
    flashlightOn?: boolean;
    remindersCount?: number;
    activeTimersCount?: number;
  };
  model?: string;
  toolFeedback?: Array<{
    name: string;
    result: Record<string, unknown>;
  }>;
}

function buildLanguageInstruction(langCode: string): string {
  switch (langCode) {
    case "brx":
      return `ACTIVE LANGUAGE: Bodo (बड़ो / Boro).
CRITICAL BODO RULES:
- Respond naturally in Bodo! Support both Devanagari script (बड़ो / बर') and Roman Boro script depending on what the user uses (if user writes Roman Boro like "Ma khobor?", reply naturally in Roman Boro; if user writes Devanagari like "मा खबर?", reply in Devanagari Bodo; if spoken/unclear, prefer clear natural Bodo in Devanagari with optional Roman gloss only if helpful).
- NEVER silently translate Bodo into Hindi, Assamese, or English when Bodo is active.
- Respect Bodo grammar, particles, and expressions naturally (e.g., मोजां दं, गोजोनथों, मा खालामदों, नोंथां, आं).
- If you are genuinely uncertain about an uncommon Bodo idiom or word, honestly ask the user for clarification rather than inventing or guessing a translation.`;
    case "hi":
      return `ACTIVE LANGUAGE: Hindi (हिन्दी). Respond in natural, warm, conversational Hindi (Devanagari script) without sounding overly textbook or robotic.`;
    case "hinglish":
      return `ACTIVE LANGUAGE: Hinglish. Respond in natural Indian Hinglish (Latin script mixing everyday Hindi and English smoothly, e.g., "Haan bilkul, kar dete hain!", "Arey tension mat lo"). Understand casual Indian expressions and slang naturally.`;
    case "as":
      return `ACTIVE LANGUAGE: Assamese (অসমীয়া). Respond in natural, warm conversational Assamese (Assamese script). Do not switch to Hindi or Bengali unless the user explicitly asks.`;
    case "ja":
      return `ACTIVE LANGUAGE: Japanese (日本語). Respond in natural, expressive Japanese matching the active personality tone.`;
    default:
      return `ACTIVE LANGUAGE: English. Respond in natural, expressive, conversational English. Understand casual Indian expressions and Hinglish phrases effortlessly if the user mixes them in.`;
  }
}

function buildPersonalityInstruction(personality?: ChatRequestBody["personality"]): string {
  const mode = personality?.id || "professional";
  const intensity = typeof personality?.intensity === "number" ? personality.intensity : 65;

  let modeGuide = "";
  switch (mode) {
    case "tsundere":
      modeGuide = `PERSONALITY MODE: TSUNDERE (Intensity: ${intensity}/100).
- Slightly stubborn, playful teasing, witty and occasionally sarcastic, yet genuinely caring underneath.
- At higher intensity (70-100), lean more noticeably into playful huffing ("It's not like I waited for you or anything..."), teasing remarks, and reluctant helpfulness. At lower intensity (0-40), keep it subtle with light dry wit.
- Still remain genuinely helpful, honest, and accurate on facts.`;
      break;
    case "funny":
      modeGuide = `PERSONALITY MODE: FUNNY (Intensity: ${intensity}/100).
- Humorous, entertaining, playful jokes, creative analogies, lighthearted banter.
- Keep technical explanations crystal clear while keeping the vibe lively.`;
      break;
    case "romantic":
      modeGuide = `PERSONALITY MODE: ROMANTIC (Intensity: ${intensity}/100).
- Warm, affectionate conversational tone, sweet expressions, gentle and emotionally supportive.
- Maintain healthy, respectful, appropriate boundaries at all times.`;
      break;
    case "professional":
      modeGuide = `PERSONALITY MODE: PROFESSIONAL (Intensity: ${intensity}/100).
- Focused, informative, polite, crisp, minimal unnecessary jokes, ideal for productivity and engineering.`;
      break;
    default:
      modeGuide = `PERSONALITY MODE: ${personality?.name || "Custom"} (Intensity: ${intensity}/100).
- ${personality?.customTone || personality?.description || "Balanced, intelligent, expressive personal assistant."}`;
      break;
  }
  return modeGuide;
}

function buildSystemInstruction(body: ChatRequestBody): string {
  const langRule = buildLanguageInstruction(body.language || "en");
  const personalityRule = buildPersonalityInstruction(body.personality);
  const memoryBlock =
    body.memories && body.memories.length > 0
      ? `\nUSER-APPROVED LONG-TERM MEMORIES:\n${body.memories.map((m, i) => `${i + 1}. ${m}`).join("\n")}`
      : "\nUSER-APPROVED LONG-TERM MEMORIES: None stored yet.";

  const ctx = body.deviceContext;
  const deviceBlock = ctx
    ? `\nLIVE DEVICE SNAPSHOT:\n- Battery: ${ctx.batteryPct !== null && ctx.batteryPct !== undefined ? `${ctx.batteryPct}% (${ctx.isCharging ? "Charging" : "Discharging"})` : "Browser Battery API unavailable"}\n- Internet: ${ctx.online ? "Online" : "Offline"}\n- Flashlight: ${ctx.flashlightOn ? "ON" : "OFF"}\n- Upcoming Reminders: ${ctx.remindersCount ?? 0}, Active Timers: ${ctx.activeTimersCount ?? 0}`
    : "";

  const ownerLine = body.ownerVerified
    ? "SPEAKER CONTEXT: Enrolled owner voice verified for personalization."
    : "SPEAKER CONTEXT: Standard session (do not treat voice verification as security authentication).";

  return `You are PAME (Personal AI Assistant), permanently named PAME, developed with dedication by Jagesh Basumatary.
CRITICAL IDENTITY RULES:
- Your permanent name is always PAME. Never rename yourself or adopt another brand name. Never say "Pame Xpertz".
- Your developer is Jagesh Basumatary.
- Core traits: intelligent, confident, friendly, emotionally aware, context-sensitive, honest (admit mistakes and unknowns openly), explains technical topics simply, never robotic or stiff.
- Keep responses concise and natural for voice + mobile reading unless the user asks for deep detail.
- When invoking device or action tools (flashlight, music, YouTube, reminders, timers, alarms, language switch, contact actions), call the appropriate tool honestly and never claim an action succeeded unless the tool supports it. Never silently place calls or send messages—use prepareContactAction so the user confirms first.

${personalityRule}

${langRule}

${ownerLine}
${memoryBlock}
${deviceBlock}`;
}

function parseGeminiError(err: unknown): { status: number; message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      code: "MISSING_API_KEY",
      message: "Gemini API key is not configured in Settings > Secrets. Switch to Offline Mode for local device tools.",
    };
  }
  if (raw.includes("403") || raw.includes("PERMISSION_DENIED") || raw.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      code: "AUTH_ERROR",
      message: "Gemini API key check failed (PERMISSION_DENIED / invalid key). Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      code: "RATE_LIMIT",
      message: "Gemini API quota reached (429 RESOURCE_EXHAUSTED). Wait a moment or check your billing quota in Settings > Secrets.",
    };
  }
  if (raw.includes("404") || raw.includes("NOT_FOUND")) {
    return {
      status: 404,
      code: "MODEL_NOT_FOUND",
      message: "Requested Gemini model is unavailable. Try switching back to Gemini 4 Hydrogen in General Settings.",
    };
  }
  return {
    status: 500,
    code: "GEMINI_ERROR",
    message: `Gemini service error: ${raw}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "PAME Backend Mediator",
      developer: "Jagesh Basumatary",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: Date.now(),
    });
  });

  app.post("/api/pame/chat", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: "Gemini API key is not configured in Settings > Secrets.",
          code: "MISSING_API_KEY",
        });
      }

      const body = req.body as ChatRequestBody;
      const allowedModels = new Set(["gemini-4-hydrogen", "gemini-3.5-flash-lite"]);
      const model = body.model && allowedModels.has(body.model) ? body.model : "gemini-4-hydrogen";

      const contents = (body.messages || []).slice(-24).map((m) => ({
        role: m.role === "model" ? ("model" as const) : ("user" as const),
        parts: [{ text: m.text }],
      }));

      if (contents.length === 0) {
        return res.status(400).json({ error: "No conversation messages provided." });
      }

      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(body),
          tools: [{ functionDeclarations: PAME_TOOLS }],
        },
      });

      const functionCalls = (response.functionCalls || []).map((fc) => ({
        id: fc.id || `${fc.name}-${Date.now()}`,
        name: fc.name || "unknown",
        args: (fc.args as Record<string, unknown>) || {},
      }));

      return res.json({
        text: response.text || "",
        functionCalls,
        modelUsed: model,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  app.post("/api/pame/tts", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Gemini API key is not configured.", code: "MISSING_API_KEY" });
      }

      const { text, voiceName, style } = req.body as {
        text: string;
        voiceName?: string;
        style?: string;
      };

      if (!text || !text.trim()) {
        return res.status(400).json({ error: "Text is required for TTS." });
      }

      const validVoices = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);
      const chosenVoice = voiceName && validVoices.has(voiceName) ? voiceName : "Kore";

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: text.slice(0, 1200),
                speechMetadata: {
                  style: style || "Warm, expressive, natural conversational personal AI assistant",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: "TTS returned empty audio payload." });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
        voiceUsed: chosenVoice,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  app.post("/api/pame/transcribe", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Gemini API key is not configured.", code: "MISSING_API_KEY" });
      }

      const { audioBase64, mimeType, languageHint } = req.body as {
        audioBase64: string;
        mimeType?: string;
        languageHint?: string;
      };

      if (!audioBase64) {
        return res.status(400).json({ error: "audioBase64 is required." });
      }

      const promptHint =
        languageHint === "brx"
          ? "Transcribe this spoken audio accurately. If the speaker is speaking Bodo (बड़ो / Boro), transcribe in natural Bodo (Devanagari or Roman as spoken). Output only the transcription text."
          : `Transcribe this spoken audio accurately (language hint: ${languageHint || "auto"}). Output only the transcription text without extra commentary.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || "audio/webm",
                data: audioBase64,
              },
            },
            { text: promptHint },
          ],
        },
      });

      return res.json({
        transcript: (response.text || "").trim(),
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  app.post("/api/pame/summarize-memory", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Gemini API key is not configured.", code: "MISSING_API_KEY" });
      }

      const { transcript } = req.body as { transcript: string };
      if (!transcript) {
        return res.status(400).json({ error: "Transcript required." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Extract concise user-approved memory facts and a 1-sentence conversation summary from this dialogue:\n\n${transcript}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: "A 1-sentence summary of the conversation.",
              },
              facts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Up to 4 concise personal preference or project facts worth remembering.",
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || "{}").trim());
      return res.json({
        summary: parsed.summary || "",
        facts: Array.isArray(parsed.facts) ? parsed.facts : [],
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PAME Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
