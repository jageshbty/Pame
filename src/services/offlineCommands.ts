import {
  LanguageCode,
  MemoryItem,
  ReminderItem,
  TimerItem,
} from "../types/pame";

export interface OfflineCommandContext {
  batteryPct: number | null;
  isCharging: boolean | null;
  online: boolean;
  flashlightOn: boolean;
  reminders: ReminderItem[];
  memories: MemoryItem[];
  language: LanguageCode;
  onToggleFlashlight: (on: boolean) => Promise<{ ok: boolean; note: string }>;
  onCreateTimer: (label: string, seconds: number) => TimerItem;
  onOpenApp: (appName: string) => { ok: boolean; note: string };
  onMusicAction: (cmd: "play" | "pause" | "next" | "previous") => string;
}

export interface OfflineResult {
  handledLocally: boolean;
  reply: string;
  actionSummary?: string;
}

export async function processOfflineCommand(
  input: string,
  ctx: OfflineCommandContext
): Promise<OfflineResult> {
  const q = input.toLowerCase().trim();

  // Flashlight commands
  if (/(flashlight|torch|light on|टॉर्च|जलाओ)/.test(q) && /(on|turn on|enable|start|जला)/.test(q)) {
    const res = await ctx.onToggleFlashlight(true);
    return {
      handledLocally: true,
      reply: `Offline local command executed: ${res.note}`,
      actionSummary: "Flashlight ON",
    };
  }
  if (/(flashlight|torch|light|टॉर्च)/.test(q) && /(off|turn off|disable|stop|बंद)/.test(q)) {
    const res = await ctx.onToggleFlashlight(false);
    return {
      handledLocally: true,
      reply: `Offline local command executed: ${res.note}`,
      actionSummary: "Flashlight OFF",
    };
  }
  if (/(flashlight|torch)/.test(q) && /(status|check)/.test(q)) {
    return {
      handledLocally: true,
      reply: `Flashlight is currently ${ctx.flashlightOn ? "ON" : "OFF"} (checked locally).`,
    };
  }

  // Battery status
  if (/(battery|charging|charge|बैटरी)/.test(q)) {
    if (ctx.batteryPct === null) {
      return {
        handledLocally: true,
        reply:
          "Checked locally: This browser does not expose the Battery Status API. On native Android, PAME reads BatteryManager directly.",
      };
    }
    return {
      handledLocally: true,
      reply: `Local battery status: ${ctx.batteryPct}% (${ctx.isCharging ? "Charging" : "Discharging"}).`,
      actionSummary: `Battery ${ctx.batteryPct}%`,
    };
  }

  // Network / Internet status
  if (/(internet|network|wifi|online|offline|connection)/.test(q)) {
    return {
      handledLocally: true,
      reply: ctx.online
        ? "Browser reports network connectivity is active."
        : "Offline mode active: No internet connection is available to reach Gemini cloud services.",
    };
  }

  // Timers (e.g. "timer 5 min" or "set timer 30 sec")
  const timerMatch = q.match(/timer.*?(\d+)\s*(sec|second|seconds|min|minute|minutes|hr|hour|hours)?/);
  if (timerMatch) {
    const num = Math.max(1, parseInt(timerMatch[1], 10));
    const unit = timerMatch[2] || "min";
    const seconds = unit.startsWith("sec") ? num : unit.startsWith("h") ? num * 3600 : num * 60;
    const item = ctx.onCreateTimer(`Offline Timer (${num} ${unit})`, seconds);
    return {
      handledLocally: true,
      reply: `Local countdown timer started for ${num} ${unit} (${item.totalSeconds}s).`,
      actionSummary: `Timer ${num} ${unit}`,
    };
  }

  // Upcoming reminders
  if (/(reminder|reminders|upcoming|schedule)/.test(q)) {
    const pending = ctx.reminders.filter((r) => !r.completed);
    if (pending.length === 0) {
      return {
        handledLocally: true,
        reply: "You have no upcoming local reminders saved right now.",
      };
    }
    const list = pending.map((r) => `• ${r.title} (${r.timeLabel})`).join("\n");
    return {
      handledLocally: true,
      reply: `Upcoming local reminders (${pending.length}):\n${list}`,
    };
  }

  // Music controls
  if (/(play music|resume music|start music)/.test(q)) {
    const note = ctx.onMusicAction("play");
    return { handledLocally: true, reply: note, actionSummary: "Music Play" };
  }
  if (/(pause music|stop music)/.test(q)) {
    const note = ctx.onMusicAction("pause");
    return { handledLocally: true, reply: note, actionSummary: "Music Pause" };
  }
  if (/(next track|next song|skip)/.test(q)) {
    const note = ctx.onMusicAction("next");
    return { handledLocally: true, reply: note, actionSummary: "Next Track" };
  }

  // Open apps
  const openAppMatch = q.match(/open\s+(youtube|calculator|instagram|music|whatsapp)/);
  if (openAppMatch) {
    const res = ctx.onOpenApp(openAppMatch[1]);
    return {
      handledLocally: true,
      reply: res.note,
      actionSummary: `Open ${openAppMatch[1]}`,
    };
  }

  // Memory search locally
  if (/(memory|memories|what do you remember)/.test(q)) {
    if (ctx.memories.length === 0) {
      return {
        handledLocally: true,
        reply: "Local memory vault is currently empty.",
      };
    }
    return {
      handledLocally: true,
      reply: `Locally stored memories (${ctx.memories.length}):\n${ctx.memories
        .map((m, i) => `${i + 1}. ${m.fact}`)
        .join("\n")}`,
    };
  }

  // Honest offline refusal for cloud AI queries
  const bodos =
    ctx.language === "brx"
      ? "दा आं अफलाइन दं (Offline Mode)। Gemini क्लाउड AI मडेलजों जोंनाय गैला। नाथाय नोंथाङा बॅटारि, फ्ल्यासलाइट, टाइमार, एबा लोकल मेमोरि चेक खालामनो हायो।"
      : null;

  return {
    handledLocally: false,
    reply:
      bodos ||
      "Offline Mode is active — Gemini cloud AI is unreachable without internet. I never pretend a cloud model is responding offline. You can still use local commands: 'check battery', 'flashlight on/off', 'set timer 5 min', 'upcoming reminders', 'play music', or 'what do you remember'.",
  };
}
