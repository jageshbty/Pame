import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Brain,
  Code2,
  Cpu,
  DownloadCloud,
  Globe,
  History,
  Info,
  Menu,
  MessageSquare,
  Mic,
  Palette,
  RotateCcw,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Square,
  UserCheck,
  X,
} from "lucide-react";
import { AssistantStage } from "./components/AssistantStage";
import { DeviceAndToolsView } from "./components/DeviceAndToolsView";
import { MemoryAndHistoryView } from "./components/MemoryAndHistoryView";
import { PrivacyBackupVoiceView } from "./components/PrivacyBackupVoiceView";
import { PersonalityAndLanguageView } from "./components/PersonalityAndLanguageView";
import {
  BatterySnapshot,
  checkNetworkDiagnostics,
  musicPlayer,
  NetworkDiagnostics,
  playAlertChime,
  readBrowserBattery,
} from "./services/deviceEngine";
import { processOfflineCommand } from "./services/offlineCommands";
import {
  AlarmItem,
  AppScreen,
  BUILTIN_PERSONALITIES,
  ChatMessage,
  ConversationThread,
  DEFAULT_SETTINGS,
  LanguageCode,
  MemoryItem,
  NotificationItem,
  OrbState,
  PameSettings,
  PendingConfirmation,
  PersonalityPreset,
  ReminderItem,
  SmartHomeDevice,
  SUPPORTED_LANGUAGES,
  TimerItem,
  ToolCallBadge,
  VoiceEnrollmentProfile,
} from "./types/pame";

const STORAGE_KEYS = {
  settings: "pame.settings.v1",
  personalities: "pame.personalities.v1",
  activePersonalityId: "pame.activePersonalityId.v1",
  language: "pame.language.v1",
  memories: "pame.memories.v1",
  threads: "pame.threads.v1",
  reminders: "pame.reminders.v1",
  alarms: "pame.alarms.v1",
  voiceProfile: "pame.voiceProfile.v1",
  smartDevices: "pame.smartDevices.v1",
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DEFAULT_SMART_DEVICES: SmartHomeDevice[] = [
  { id: "d1", name: "Desk Lamp", room: "Studio", type: "light", isOn: true, level: 80, requiresConfirmation: false },
  { id: "d2", name: "Workstation Plug", room: "Studio", type: "plug", isOn: true, requiresConfirmation: false },
  { id: "d3", name: "Living Room AC", room: "Living Room", type: "thermostat", isOn: false, level: 24, requiresConfirmation: false },
  { id: "d4", name: "Main Entrance Lock", room: "Entry", type: "lock", isOn: true, requiresConfirmation: true },
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>("assistant");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Settings & Personality
  const [settings, setSettings] = useState<PameSettings>(() =>
    loadJson<PameSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [personalities, setPersonalities] = useState<PersonalityPreset[]>(() =>
    loadJson<PersonalityPreset[]>(STORAGE_KEYS.personalities, BUILTIN_PERSONALITIES)
  );
  const [activePersonalityId, setActivePersonalityId] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.activePersonalityId, "professional")
  );
  const [activeLanguage, setActiveLanguage] = useState<LanguageCode>(() => {
    const savedSettings = loadJson<PameSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    if (!savedSettings.rememberLanguageConsent) return "en";
    return loadJson<LanguageCode>(STORAGE_KEYS.language, "en");
  });

  // Memory & Threads
  const [memories, setMemories] = useState<MemoryItem[]>(() =>
    loadJson<MemoryItem[]>(STORAGE_KEYS.memories, [])
  );
  const [threads, setThreads] = useState<ConversationThread[]>(() => {
    const existing = loadJson<ConversationThread[]>(STORAGE_KEYS.threads, []);
    if (existing.length > 0) return existing;
    return [
      {
        id: `thread-${Date.now()}`,
        title: "New Session",
        createdAt: Date.now(),
        updatedAt: Date.now(),
        language: "en",
        messages: [],
      },
    ];
  });
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0]?.id || "");
  const [isSummarizing, setIsSummarizing] = useState(false);

  // Orb, Voice, Audio & Emergency Stop
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [isEmergencyStopped, setIsEmergencyStopped] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isMicRecording, setIsMicRecording] = useState(false);
  const [micMode, setMicMode] = useState<"speech-api" | "gemini-audio">("speech-api");
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Device State & Tools
  const [battery, setBattery] = useState<BatterySnapshot>({
    supported: false,
    percentage: null,
    charging: null,
    dischargingTime: null,
  });
  const [network, setNetwork] = useState<NetworkDiagnostics>({
    browserOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
    apiReachable: true,
    geminiConfigured: true,
    connectionType: "unknown",
    downlinkMbps: null,
    checkedAt: Date.now(),
  });
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [flashlightNote, setFlashlightNote] = useState<string | null>(null);
  const [screenTorchOverlay, setScreenTorchOverlay] = useState(false);
  const [showCalculatorModal, setShowCalculatorModal] = useState(false);
  const [calcExpr, setCalcExpr] = useState("");
  const [musicState, setMusicState] = useState(() => musicPlayer.getState());

  // Timers, Alarms, Reminders
  const [reminders, setReminders] = useState<ReminderItem[]>(() =>
    loadJson<ReminderItem[]>(STORAGE_KEYS.reminders, [])
  );
  const [timers, setTimers] = useState<TimerItem[]>([]);
  const [alarms, setAlarms] = useState<AlarmItem[]>(() =>
    loadJson<AlarmItem[]>(STORAGE_KEYS.alarms, [])
  );

  // Notifications & Smart Home
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [smartDevices, setSmartDevices] = useState<SmartHomeDevice[]>(() =>
    loadJson<SmartHomeDevice[]>(STORAGE_KEYS.smartDevices, DEFAULT_SMART_DEVICES)
  );

  // Voice Profile & Confirmation
  const [voiceProfile, setVoiceProfile] = useState<VoiceEnrollmentProfile>(() =>
    loadJson<VoiceEnrollmentProfile>(STORAGE_KEYS.voiceProfile, {
      enrolled: false,
      ownerLabel: "Owner",
      enrolledAt: 0,
      sensitivity: 78,
      featureVector: [],
      consentAccepted: false,
    })
  );
  const [ownerVerified, setOwnerVerified] = useState<boolean | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null);

  // Refs for cleanup & interruption
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeTorchTrackRef = useRef<MediaStreamTrack | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioLevelRafRef = useRef<number | null>(null);

  // Persist locally
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.personalities, JSON.stringify(personalities));
  }, [personalities]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activePersonalityId, JSON.stringify(activePersonalityId));
  }, [activePersonalityId]);
  useEffect(() => {
    if (settings.rememberLanguageConsent) {
      localStorage.setItem(STORAGE_KEYS.language, JSON.stringify(activeLanguage));
    }
  }, [activeLanguage, settings.rememberLanguageConsent]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.memories, JSON.stringify(memories));
  }, [memories]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.threads, JSON.stringify(threads));
  }, [threads]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
  }, [reminders]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
  }, [alarms]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.voiceProfile, JSON.stringify(voiceProfile));
  }, [voiceProfile]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.smartDevices, JSON.stringify(smartDevices));
  }, [smartDevices]);

  const activePersonality = useMemo(
    () => personalities.find((p) => p.id === activePersonalityId) || personalities[0],
    [personalities, activePersonalityId]
  );

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || threads[0],
    [threads, activeThreadId]
  );

  const isOffline = settings.offlineModeForced || !network.browserOnline || !network.apiReachable;

  // Diagnostics refresh
  const refreshDiagnostics = useCallback(async () => {
    const [b, n] = await Promise.all([readBrowserBattery(), checkNetworkDiagnostics()]);
    setBattery(b);
    setNetwork(n);
  }, []);

  useEffect(() => {
    void refreshDiagnostics();
    const onOnline = () => void refreshDiagnostics();
    const onOffline = () => void refreshDiagnostics();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refreshDiagnostics]);

  // Countdown tick for timers & reminders
  useEffect(() => {
    const id = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.remainingSeconds <= 0) return t;
          const next = t.remainingSeconds - 1;
          if (next === 0) {
            playAlertChime();
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("PAME Timer Complete", { body: `${t.label} has finished.` });
            }
            return { ...t, remainingSeconds: 0, running: false };
          }
          return { ...t, remainingSeconds: next };
        })
      );

      const now = Date.now();
      setReminders((prev) => {
        let changed = false;
        const updated = prev.map((r) => {
          if (!r.completed && r.triggerAt <= now) {
            changed = true;
            playAlertChime();
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("PAME Reminder", { body: r.title });
            }
            return { ...r, completed: true };
          }
          return r;
        });
        return changed ? updated : prev;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Stop speech playback cleanly
  const stopSpeaking = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = "";
      activeAudioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLevel(0);
    setOrbState((prev) => (prev === "speaking" ? "idle" : prev));
  }, []);

  // Stop active microphone capture & release hardware stream
  const stopMicCapture = useCallback(() => {
    if (audioLevelRafRef.current !== null) {
      cancelAnimationFrame(audioLevelRafRef.current);
      audioLevelRafRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setIsMicRecording(false);
    setAudioLevel(0);
  }, []);

  // EMERGENCY STOP: interrupts TTS, AI request, mic, wake-word, and music
  const handleEmergencyStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    stopSpeaking();
    stopMicCapture();
    if (wakeRecognitionRef.current) {
      try {
        wakeRecognitionRef.current.stop();
      } catch {
        // ignore
      }
      wakeRecognitionRef.current = null;
    }
    musicPlayer.pause();
    setMusicState(musicPlayer.getState());
    setIsEmergencyStopped(true);
    setOrbState("stopped");
  }, [stopMicCapture, stopSpeaking]);

  const handleResumeAssistant = useCallback(() => {
    setIsEmergencyStopped(false);
    setOrbState("idle");
  }, []);

  // Speak text using Gemini 3.8 TTS or Browser SpeechSynthesis fallback
  const speakText = useCallback(
    async (text: string) => {
      if (isEmergencyStopped || !text.trim()) return;
      stopSpeaking();
      setOrbState("speaking");

      const useBrowserFallback = () => {
        if (!("speechSynthesis" in window)) {
          setOrbState("idle");
          return;
        }
        const utter = new SpeechSynthesisUtterance(text);
        const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === activeLanguage);
        utter.lang = langObj?.bcp47 || "en-IN";
        utter.rate = settings.speechRate;
        utter.onend = () => {
          setAudioLevel(0);
          setOrbState((cur) => (cur === "speaking" ? "idle" : cur));
        };
        utter.onerror = () => {
          setAudioLevel(0);
          setOrbState((cur) => (cur === "speaking" ? "idle" : cur));
        };
        setAudioLevel(0.42);
        window.speechSynthesis.speak(utter);
      };

      if (settings.ttsEngine === "browser-tts" || isOffline) {
        useBrowserFallback();
        return;
      }

      try {
        const res = await fetch("/api/pame/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            voiceName: settings.ttsVoice,
            style: activePersonality.ttsStyle,
          }),
        });
        if (!res.ok) {
          useBrowserFallback();
          return;
        }
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) {
          useBrowserFallback();
          return;
        }

        const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
        audio.playbackRate = settings.speechRate;
        activeAudioRef.current = audio;

        let waveInterval = window.setInterval(() => {
          setAudioLevel(0.35 + Math.random() * 0.45);
        }, 90);

        audio.onended = () => {
          clearInterval(waveInterval);
          activeAudioRef.current = null;
          setAudioLevel(0);
          setOrbState((cur) => (cur === "speaking" ? "idle" : cur));
        };
        audio.onerror = () => {
          clearInterval(waveInterval);
          activeAudioRef.current = null;
          useBrowserFallback();
        };

        await audio.play();
      } catch {
        useBrowserFallback();
      }
    },
    [
      activeLanguage,
      activePersonality.ttsStyle,
      isEmergencyStopped,
      isOffline,
      settings.speechRate,
      settings.ttsEngine,
      settings.ttsVoice,
      stopSpeaking,
    ]
  );

  // Flashlight control
  const handleToggleFlashlight = useCallback(async (on: boolean): Promise<{ ok: boolean; note: string }> => {
    if (!on) {
      if (activeTorchTrackRef.current) {
        activeTorchTrackRef.current.stop();
        activeTorchTrackRef.current = null;
      }
      setFlashlightOn(false);
      setScreenTorchOverlay(false);
      const note = "Flashlight turned OFF.";
      setFlashlightNote(note);
      return { ok: true, note };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      const track = stream.getVideoTracks()[0];
      const capabilities = track.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
      if (capabilities && capabilities.torch) {
        await track.applyConstraints({
          advanced: [{ torch: true } as MediaTrackConstraintSet],
        });
        activeTorchTrackRef.current = track;
        setFlashlightOn(true);
        const note = "Hardware camera torch enabled.";
        setFlashlightNote(note);
        return { ok: true, note };
      }
      track.stop();
    } catch {
      // Fallback to screen torch when browser has no hardware torch permission/LED
    }

    setFlashlightOn(true);
    setScreenTorchOverlay(true);
    const note = "Hardware camera torch unsupported on this browser; bright Screen Flashlight activated instead.";
    setFlashlightNote(note);
    return { ok: true, note };
  }, []);

  const handleOpenApp = useCallback((appName: string): { ok: boolean; note: string } => {
    const key = appName.toLowerCase();
    if (key.includes("calc")) {
      setShowCalculatorModal(true);
      return { ok: true, note: "Opened PAME built-in Calculator." };
    }
    if (key.includes("music")) {
      setMusicState(musicPlayer.play());
      return { ok: true, note: "Started PAME Music Player." };
    }
    const urlMap: Record<string, string> = {
      youtube: "https://www.youtube.com",
      whatsapp: "https://web.whatsapp.com",
      instagram: "https://www.instagram.com",
    };
    const matchKey = Object.keys(urlMap).find((k) => key.includes(k));
    if (matchKey) {
      setPendingConfirmation({
        id: `app-${Date.now()}`,
        title: `Open ${matchKey.charAt(0).toUpperCase() + matchKey.slice(1)}`,
        description: `Launch external web link (${urlMap[matchKey]}) in a new tab?`,
        actionLabel: "Open Link",
        targetUrl: urlMap[matchKey],
      });
      return { ok: true, note: `Prepared launch confirmation for ${matchKey}.` };
    }
    return { ok: false, note: `App '${appName}' is not available in browser mode.` };
  }, []);

  const handleMusicAction = useCallback((cmd: "play" | "pause" | "next" | "previous" | "open") => {
    if (cmd === "play" || cmd === "open") {
      const s = musicPlayer.play();
      setMusicState(s);
      return `Playing '${s.track.title}'.`;
    }
    if (cmd === "pause") {
      const s = musicPlayer.pause();
      setMusicState(s);
      return "Music playback paused.";
    }
    if (cmd === "next") {
      const s = musicPlayer.next();
      setMusicState(s);
      return `Switched to next track: '${s.track.title}'.`;
    }
    const s = musicPlayer.previous();
    setMusicState(s);
    return `Switched to previous track: '${s.track.title}'.`;
  }, []);

  const handleAddTimer = useCallback((label: string, seconds: number): TimerItem => {
    const item: TimerItem = {
      id: `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      totalSeconds: seconds,
      remainingSeconds: seconds,
      running: true,
    };
    setTimers((prev) => [item, ...prev]);
    return item;
  }, []);

  const handleAddReminder = useCallback((title: string, timeLabel: string, minutesFromNow: number) => {
    const mins = Math.max(1, minutesFromNow || 10);
    const item: ReminderItem = {
      id: `rem-${Date.now()}`,
      title,
      timeLabel,
      triggerAt: Date.now() + mins * 60_000,
      completed: false,
    };
    setReminders((prev) => [item, ...prev]);
  }, []);

  const handleAddAlarm = useCallback((time24: string, label: string) => {
    const item: AlarmItem = {
      id: `alm-${Date.now()}`,
      time24,
      label,
      enabled: true,
    };
    setAlarms((prev) => [item, ...prev]);
  }, []);

  const handlePrepareContact = useCallback(
    (channel: "call" | "whatsapp" | "email", recipient: string, message?: string, subject?: string) => {
      const cleanPhone = recipient.replace(/[^\d+]/g, "");
      let targetUrl = "";
      if (channel === "call") {
        targetUrl = `tel:${cleanPhone || recipient}`;
      } else if (channel === "whatsapp") {
        const textParam = message ? `?text=${encodeURIComponent(message)}` : "";
        targetUrl = `https://wa.me/${cleanPhone.replace("+", "")}${textParam}`;
      } else {
        const params = new URLSearchParams();
        if (subject) params.set("subject", subject);
        if (message) params.set("body", message);
        targetUrl = `mailto:${recipient}?${params.toString()}`;
      }

      setPendingConfirmation({
        id: `cnt-${Date.now()}`,
        title: `Confirm ${channel.toUpperCase()} Action`,
        description: `Recipient: ${recipient}${message ? ` · Message: "${message}"` : ""}`,
        actionLabel: `Launch ${channel}`,
        channel,
        targetUrl,
      });
    },
    []
  );

  // Append message to active thread
  const appendMessageToActiveThread = useCallback(
    (msg: ChatMessage) => {
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== activeThreadId) return t;
          const nextTitle =
            t.messages.length === 0 && msg.role === "user"
              ? msg.text.slice(0, 42) + (msg.text.length > 42 ? "..." : "")
              : t.title;
          return {
            ...t,
            title: nextTitle,
            updatedAt: Date.now(),
            language: activeLanguage,
            messages: [...t.messages, msg],
          };
        })
      );
    },
    [activeLanguage, activeThreadId]
  );

  // Send Message Pipeline (Online Gemini OR Offline Command Router)
  const handleSendMessage = useCallback(
    async (text: string) => {
      if (isEmergencyStopped || !text.trim()) return;
      stopSpeaking();
      setErrorBanner(null);

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text: text.trim(),
        timestamp: Date.now(),
        language: activeLanguage,
        personalityId: activePersonalityId,
      };
      appendMessageToActiveThread(userMsg);

      // Check offline or local-only mode
      if (isOffline || settings.aiProvider === "offline-local") {
        setOrbState("thinking");
        const offlineRes = await processOfflineCommand(text, {
          batteryPct: battery.percentage,
          isCharging: battery.charging,
          online: !isOffline,
          flashlightOn,
          reminders,
          memories,
          language: activeLanguage,
          onToggleFlashlight: handleToggleFlashlight,
          onCreateTimer: handleAddTimer,
          onOpenApp: handleOpenApp,
          onMusicAction: (cmd) => handleMusicAction(cmd),
        });

        const modelMsg: ChatMessage = {
          id: `m-${Date.now()}`,
          role: "model",
          text: offlineRes.reply,
          timestamp: Date.now(),
          language: activeLanguage,
          personalityId: activePersonalityId,
          isOffline: true,
        };
        appendMessageToActiveThread(modelMsg);
        setOrbState("idle");
        if (autoSpeakReplies) {
          void speakText(offlineRes.reply);
        }
        return;
      }

      // Online Gemini request via Express mediator
      setOrbState("thinking");
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const historyPayload = [
          ...(activeThread?.messages || []).slice(-18).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          { role: "user" as const, text: text.trim() },
        ];

        const res = await fetch("/api/pame/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            messages: historyPayload,
            personality: activePersonality,
            language: activeLanguage,
            ownerVerified: ownerVerified === true,
            memories: settings.rememberContextConsent ? memories.map((m) => m.fact) : [],
            deviceContext: {
              batteryPct: battery.percentage,
              isCharging: battery.charging,
              online: true,
              flashlightOn,
              remindersCount: reminders.filter((r) => !r.completed).length,
              activeTimersCount: timers.filter((t) => t.running).length,
            },
            model: settings.geminiModel,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Server error (${res.status})`);
        }

        // Execute returned Gemini Function Calls locally via ToolExecutionEngine
        const rawCalls = (data.functionCalls || []) as Array<{
          id: string;
          name: string;
          args: Record<string, unknown>;
        }>;

        const executedBadges: ToolCallBadge[] = [];
        for (const fc of rawCalls) {
          if (fc.name === "toggleFlashlight") {
            const action = String(fc.args.action || "status");
            if (action === "on" || action === "off") {
              const r = await handleToggleFlashlight(action === "on");
              executedBadges.push({
                id: fc.id,
                name: fc.name,
                args: fc.args,
                status: "executed",
                summary: r.note,
              });
            } else {
              executedBadges.push({
                id: fc.id,
                name: fc.name,
                args: fc.args,
                status: "executed",
                summary: `Flashlight is ${flashlightOn ? "ON" : "OFF"}`,
              });
            }
          } else if (fc.name === "controlMusic") {
            const cmd = String(fc.args.command || "play") as "play" | "pause" | "next" | "previous" | "open";
            const summary = handleMusicAction(cmd);
            executedBadges.push({ id: fc.id, name: fc.name, args: fc.args, status: "executed", summary });
          } else if (fc.name === "searchYouTube") {
            const q = String(fc.args.query || "").trim();
            const ytUrl = q
              ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
              : "https://www.youtube.com";
            setPendingConfirmation({
              id: `yt-${Date.now()}`,
              title: "Open YouTube",
              description: q ? `Search YouTube for "${q}"?` : "Open YouTube homepage?",
              actionLabel: "Open YouTube",
              targetUrl: ytUrl,
            });
            executedBadges.push({
              id: fc.id,
              name: fc.name,
              args: fc.args,
              status: "needs_confirmation",
              summary: q ? `Prepared search: ${q}` : "Prepared YouTube launch",
            });
          } else if (fc.name === "openApp") {
            const appName = String(fc.args.appName || "");
            const r = handleOpenApp(appName);
            executedBadges.push({
              id: fc.id,
              name: fc.name,
              args: fc.args,
              status: r.ok ? "executed" : "unsupported",
              summary: r.note,
            });
          } else if (fc.name === "createTimer") {
            const label = String(fc.args.label || "PAME Timer");
            const secs = Math.max(5, Number(fc.args.durationSeconds) || 60);
            handleAddTimer(label, secs);
            executedBadges.push({
              id: fc.id,
              name: fc.name,
              args: fc.args,
              status: "executed",
              summary: `Started ${secs}s timer`,
            });
          } else if (fc.name === "createReminder") {
            const title = String(fc.args.title || "Reminder");
            const timeLabel = String(fc.args.timeLabel || "Soon");
            const mins = Math.max(1, Number(fc.args.minutesFromNow) || 10);
            handleAddReminder(title, timeLabel, mins);
            executedBadges.push({
              id: fc.id,
              name: fc.name,
              args: fc.args,
              status: "executed",
              summary: `Scheduled '${title}' (${timeLabel})`,
            });
          } else if (fc.name === "createAlarm") {
            const time24 = String(fc.args.time24 || "07:00");
            const label = String(fc.args.label || "PAME Alarm");
            handleAddAlarm(time24, label);
            executedBadges.push({
              id: fc.id,
              name: fc.name,
              args: fc.args,
              status: "executed",
              summary: `Alarm set for ${time24}`,
            });
          } else if (fc.name === "switchLanguage") {
            const code = String(fc.args.languageCode || "en") as LanguageCode;
            if (SUPPORTED_LANGUAGES.some((l) => l.code === code)) {
              setActiveLanguage(code);
              executedBadges.push({
                id: fc.id,
                name: fc.name,
                args: fc.args,
                status: "executed",
                summary: `Language switched to ${code}`,
              });
            }
          } else if (fc.name === "prepareContactAction") {
            const channel = String(fc.args.channel || "whatsapp") as "call" | "whatsapp" | "email";
            const recipient = String(fc.args.recipientName || "");
            const msgBody = fc.args.messageOrBody ? String(fc.args.messageOrBody) : undefined;
            const subj = fc.args.subject ? String(fc.args.subject) : undefined;
            handlePrepareContact(channel, recipient, msgBody, subj);
            executedBadges.push({
              id: fc.id,
              name: fc.name,
              args: fc.args,
              status: "needs_confirmation",
              summary: `Confirmation requested for ${channel} (${recipient})`,
            });
          } else if (fc.name === "getDeviceDiagnostics") {
            await refreshDiagnostics();
            executedBadges.push({
              id: fc.id,
              name: fc.name,
              args: fc.args,
              status: "executed",
              summary: `Battery ${battery.percentage ?? "N/A"}% · Online`,
            });
          } else if (fc.name === "saveMemoryNote") {
            const fact = String(fc.args.fact || "").trim();
            if (fact && settings.rememberContextConsent) {
              setMemories((prev) => [
                {
                  id: `mem-${Date.now()}`,
                  fact,
                  category: "note",
                  createdAt: Date.now(),
                  source: "pame_suggested",
                },
                ...prev,
              ]);
              executedBadges.push({
                id: fc.id,
                name: fc.name,
                args: fc.args,
                status: "executed",
                summary: "Saved to Memory Vault",
              });
            }
          }
        }

        const replyText =
          (data.text || "").trim() ||
          (executedBadges.length > 0
            ? executedBadges.map((b) => b.summary).join(" · ")
            : "Done!");

        const modelMsg: ChatMessage = {
          id: `m-${Date.now()}`,
          role: "model",
          text: replyText,
          timestamp: Date.now(),
          language: activeLanguage,
          personalityId: activePersonalityId,
          toolCalls: executedBadges.length > 0 ? executedBadges : undefined,
        };
        appendMessageToActiveThread(modelMsg);
        setOrbState("idle");

        if (autoSpeakReplies) {
          void speakText(replyText);
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          return;
        }
        const msg = err instanceof Error ? err.message : "Failed to reach PAME Gemini backend.";
        setErrorBanner(msg);
        setOrbState("idle");
      } finally {
        abortControllerRef.current = null;
      }
    },
    [
      activeLanguage,
      activePersonality,
      activePersonalityId,
      activeThread?.messages,
      appendMessageToActiveThread,
      autoSpeakReplies,
      battery.charging,
      battery.percentage,
      flashlightOn,
      handleAddAlarm,
      handleAddReminder,
      handleAddTimer,
      handleMusicAction,
      handleOpenApp,
      handlePrepareContact,
      handleToggleFlashlight,
      isEmergencyStopped,
      isOffline,
      memories,
      ownerVerified,
      refreshDiagnostics,
      reminders,
      settings.aiProvider,
      settings.geminiModel,
      settings.rememberContextConsent,
      speakText,
      stopSpeaking,
      timers,
    ]
  );

  // Start / Stop Voice Input (Browser SpeechRecognition OR Gemini 3.5 Audio Transcribe)
  const handleToggleMic = useCallback(async () => {
    if (isEmergencyStopped) return;
    if (isMicRecording) {
      stopMicCapture();
      setOrbState("idle");
      return;
    }

    // Interrupt PAME speech naturally when user starts speaking
    stopSpeaking();
    setErrorBanner(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      // Live audio amplitude meter for PameOrb
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateMeter = () => {
        if (!micStreamRef.current) {
          void audioCtx.close();
          return;
        }
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setAudioLevel(Math.min(1, avg / 90));
        audioLevelRafRef.current = requestAnimationFrame(updateMeter);
      };
      audioLevelRafRef.current = requestAnimationFrame(updateMeter);

      const SpeechRecCtor = (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ||
        (
          window as unknown as {
            webkitSpeechRecognition?: new () => SpeechRecognitionLike;
          }
        ).webkitSpeechRecognition;

      // Use Gemini Audio Transcribe if selected OR if SpeechRecognition unsupported OR if Bodo/Assamese is active
      const shouldUseGeminiAudio =
        micMode === "gemini-audio" || !SpeechRecCtor || activeLanguage === "brx" || activeLanguage === "as";

      if (shouldUseGeminiAudio) {
        const recorder = new MediaRecorder(stream);
        const chunks: BlobPart[] = [];
        mediaRecorderRef.current = recorder;
        setIsMicRecording(true);
        setOrbState("listening");

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = async () => {
          stopMicCapture();
          if (chunks.length === 0) {
            setOrbState("idle");
            return;
          }
          setOrbState("thinking");
          const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          const buf = await blob.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = "";
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);

          try {
            const res = await fetch("/api/pame/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type || "audio/webm",
                languageHint: activeLanguage,
              }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Transcription failed");
            if (data.transcript) {
              await handleSendMessage(data.transcript);
            } else {
              setOrbState("idle");
              setErrorBanner("No speech detected in audio clip.");
            }
          } catch (err) {
            setOrbState("idle");
            setErrorBanner(err instanceof Error ? err.message : "Audio transcription failed.");
          }
        };
        recorder.start();
        return;
      }

      // Browser Web Speech Recognition
      const rec = new SpeechRecCtor();
      const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === activeLanguage);
      rec.lang = langObj?.bcp47 || "en-IN";
      rec.continuous = false;
      rec.interimResults = false;
      recognitionRef.current = rec;
      setIsMicRecording(true);
      setOrbState("listening");

      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        stopMicCapture();
        if (transcript) {
          void handleSendMessage(transcript);
        } else {
          setOrbState("idle");
        }
      };
      rec.onerror = (ev) => {
        stopMicCapture();
        setOrbState("idle");
        if (ev.error && ev.error !== "aborted") {
          setErrorBanner(`Speech recognition error (${ev.error}). Try switching mic mode to Gemini Audio.`);
        }
      };
      rec.onend = () => {
        stopMicCapture();
        setOrbState((prev) => (prev === "listening" ? "idle" : prev));
      };
      rec.start();
    } catch {
      stopMicCapture();
      setOrbState("idle");
      setErrorBanner("Microphone access denied or unavailable. Check browser permissions.");
    }
  }, [
    activeLanguage,
    handleSendMessage,
    isEmergencyStopped,
    isMicRecording,
    micMode,
    stopMicCapture,
    stopSpeaking,
  ]);

  // Optional Wake-Word listener ("Hey PAME") when user explicitly enables it
  useEffect(() => {
    if (!settings.wakeWordEnabled || isEmergencyStopped || isMicRecording) {
      if (wakeRecognitionRef.current) {
        try {
          wakeRecognitionRef.current.stop();
        } catch {
          // ignore
        }
        wakeRecognitionRef.current = null;
      }
      return;
    }

    const SpeechRecCtor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecCtor) return;

    const wakeRec = new SpeechRecCtor();
    wakeRec.continuous = true;
    wakeRec.interimResults = false;
    wakeRec.lang = "en-IN";
    wakeRecognitionRef.current = wakeRec;

    const phrase = (settings.wakeWordPhrase || "Hey PAME").toLowerCase().trim();
    wakeRec.onresult = (ev) => {
      const idx = ev.results.length - 1;
      const text = ev.results[idx]?.[0]?.transcript?.toLowerCase().trim() || "";
      if (text.includes(phrase) || text.includes("hey pame") || text.includes("pame")) {
        const cleaned = text.replace(phrase, "").replace("hey pame", "").trim();
        if (cleaned.length > 2) {
          void handleSendMessage(cleaned);
        } else {
          void handleToggleMic();
        }
      }
    };
    wakeRec.onerror = () => {
      // silent backoff if browser denies background speech recognition
    };
    try {
      wakeRec.start();
    } catch {
      // ignore
    }

    return () => {
      try {
        wakeRec.stop();
      } catch {
        // ignore
      }
      wakeRecognitionRef.current = null;
    };
  }, [
    handleSendMessage,
    handleToggleMic,
    isEmergencyStopped,
    isMicRecording,
    settings.wakeWordEnabled,
    settings.wakeWordPhrase,
  ]);

  const handleSummarizeActiveChat = async () => {
    if (!activeThread || activeThread.messages.length === 0) {
      setErrorBanner("Start a conversation first before summarizing.");
      return;
    }
    setIsSummarizing(true);
    try {
      const transcript = activeThread.messages
        .map((m) => `${m.role === "user" ? "User" : "PAME"}: ${m.text}`)
        .join("\n");
      const res = await fetch("/api/pame/summarize-memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Summarization failed");
      const facts = (data.facts || []) as string[];
      if (facts.length > 0) {
        setMemories((prev) => [
          ...facts.map((fact, idx) => ({
            id: `mem-${Date.now()}-${idx}`,
            fact,
            category: "note" as const,
            createdAt: Date.now(),
            source: "pame_suggested" as const,
          })),
          ...prev,
        ]);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not summarize chat.");
    } finally {
      setIsSummarizing(false);
    }
  };

  const navItems: Array<{ id: AppScreen; label: string; icon: typeof MessageSquare }> = [
    { id: "assistant", label: "Assistant", icon: MessageSquare },
    { id: "personality", label: "Personality", icon: Sliders },
    { id: "language", label: "Languages", icon: Globe },
    { id: "avatar", label: "Avatar & Holo", icon: Palette },
    { id: "device", label: "Device Tools", icon: Cpu },
    { id: "memory", label: "Memory Vault", icon: Brain },
    { id: "history", label: "Chat Search", icon: History },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "enrollment", label: "Owner Voice", icon: UserCheck },
    { id: "privacy", label: "Privacy", icon: Shield },
    { id: "onboarding", label: "Permissions", icon: ShieldCheck },
    { id: "backup", label: "Backup", icon: DownloadCloud },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "kotlin", label: "Android Kotlin", icon: Code2 },
    { id: "about", label: "About PAME", icon: Info },
  ];

  const handleNavSelect = (id: AppScreen) => {
    setScreen(id);
    setMobileMenuOpen(false);
    if (id === "voice") {
      setIsVoiceMode(true);
      setScreen("assistant");
    } else if (id === "assistant") {
      setIsVoiceMode(false);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#06060A] text-[#F4F4F8]">
      {/* Screen Flashlight Fallback Overlay */}
      {screenTorchOverlay && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 text-black">
          <p className="text-lg font-semibold">Screen Flashlight Active</p>
          <p className="text-sm text-zinc-600 mt-1">Using display brightness since hardware camera torch is unavailable.</p>
          <button
            type="button"
            onClick={() => void handleToggleFlashlight(false)}
            className="mt-6 min-h-[48px] px-6 py-3 rounded-2xl bg-black text-white text-sm font-semibold"
          >
            Turn Flashlight OFF
          </button>
        </div>
      )}

      {/* Built-in Calculator Modal */}
      {showCalculatorModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs p-5 rounded-2xl bg-[#0E0E17] border border-white/[0.12] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">PAME Calculator</h3>
              <button
                type="button"
                onClick={() => setShowCalculatorModal(false)}
                aria-label="Close calculator"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={calcExpr}
              onChange={(e) => setCalcExpr(e.target.value)}
              placeholder="0"
              className="w-full px-3.5 py-3 rounded-xl bg-[#06060A] border border-white/[0.08] font-mono text-right text-lg text-white"
            />
            <div className="grid grid-cols-4 gap-2">
              {["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+"].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    if (k === "=") {
                      try {
                        const sanitized = calcExpr.replace(/[^0-9+\-*/(). ]/g, "");
                        if (sanitized) {
                          const result = Function(`"use strict"; return (${sanitized})`)();
                          setCalcExpr(String(result));
                        }
                      } catch {
                        setCalcExpr("Error");
                      }
                    } else {
                      setCalcExpr((prev) => (prev === "Error" ? k : prev + k));
                    }
                  }}
                  className={`min-h-[44px] rounded-xl font-mono text-sm font-semibold ${
                    k === "=" ? "bg-violet-600 text-white" : "bg-white/[0.06] hover:bg-white/[0.12] text-white"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCalcExpr("")}
              className="w-full min-h-[38px] rounded-xl bg-white/[0.04] text-xs text-zinc-400 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-white/[0.08] bg-[#08080E] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation drawer"
            className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 rounded-xl text-zinc-300 hover:bg-white/[0.06] inline-flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => handleNavSelect("assistant")}
            className="text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            PAME 🪷
          </button>
        </div>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
          {[
            { id: "assistant" as AppScreen, label: "Assistant" },
            { id: "personality" as AppScreen, label: "Personality" },
            { id: "language" as AppScreen, label: "Languages" },
            { id: "device" as AppScreen, label: "Devices" },
            { id: "kotlin" as AppScreen, label: "Kotlin" },
          ].map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNavSelect(link.id)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                screen === link.id
                  ? "text-white underline decoration-violet-500 underline-offset-8"
                  : "hover:text-white"
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 Primary Action — Always-Accessible Emergency Stop / Resume */}
        <div className="shrink-0">
          {isEmergencyStopped ? (
            <button
              type="button"
              onClick={handleResumeAssistant}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart PAME</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEmergencyStop}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-xs font-semibold text-red-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Emergency Stop</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="flex-1 min-h-0 flex relative">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-56 shrink-0 flex-col border-r border-white/[0.08] bg-[#07070C] py-3 px-2.5 overflow-y-auto">
          <div className="space-y-0.5 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavSelect(item.id)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2.5 transition-colors text-left ${
                    active
                      ? "bg-violet-600/20 text-white border border-violet-500/30"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-violet-400" : "text-zinc-500"}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="pt-3 mt-3 border-t border-white/[0.06] px-2 text-[11px] text-zinc-500">
            Made with dedication by Jagesh Basumatary 🪷
          </div>
        </aside>

        {/* Mobile Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-64 max-w-[80vw] h-full bg-[#09090F] border-r border-white/[0.1] p-3 overflow-y-auto z-50 flex flex-col">
              <div className="flex items-center justify-between px-2 pb-3 mb-2 border-b border-white/[0.08]">
                <span className="text-sm font-display font-semibold text-white">PAME Screens</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close drawer"
                  className="p-1.5 rounded-lg text-zinc-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1 flex-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = screen === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavSelect(item.id)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-3 text-left ${
                        active ? "bg-violet-600/25 text-white" : "text-zinc-300 hover:bg-white/[0.05]"
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? "text-violet-400" : "text-zinc-500"}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        )}

        {/* Active Screen Content */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#06060A]">
          {(screen === "assistant" || screen === "voice") && (
            <AssistantStage
              orbState={orbState}
              audioLevel={audioLevel}
              avatarTheme={settings.avatarTheme}
              hologramGrid={settings.hologramGridOverlay}
              messages={activeThread?.messages || []}
              activePersonality={activePersonality}
              activeLanguage={activeLanguage}
              isVoiceMode={isVoiceMode}
              onToggleVoiceMode={setIsVoiceMode}
              isOffline={isOffline}
              batteryPct={battery.percentage}
              isCharging={battery.charging}
              isEmergencyStopped={isEmergencyStopped}
              onEmergencyStop={handleEmergencyStop}
              onResumeAssistant={handleResumeAssistant}
              onSendMessage={(text) => void handleSendMessage(text)}
              isMicRecording={isMicRecording}
              micMode={micMode}
              onChangeMicMode={setMicMode}
              onToggleMic={() => void handleToggleMic()}
              onStopSpeaking={stopSpeaking}
              wakeWordEnabled={settings.wakeWordEnabled}
              wakeWordPhrase={settings.wakeWordPhrase}
              ownerVerified={ownerVerified}
              pendingConfirmation={pendingConfirmation}
              onResolveConfirmation={(approved) => {
                if (approved && pendingConfirmation?.targetUrl) {
                  const a = document.createElement("a");
                  a.href = pendingConfirmation.targetUrl;
                  a.target = "_blank";
                  a.rel = "noopener noreferrer";
                  a.click();
                }
                setPendingConfirmation(null);
              }}
              errorBanner={errorBanner}
              onDismissError={() => setErrorBanner(null)}
              autoSpeakReplies={autoSpeakReplies}
              onToggleAutoSpeak={() => setAutoSpeakReplies((v) => !v)}
              onSpeakMessage={(text) => void speakText(text)}
            />
          )}

          {(screen === "personality" || screen === "language" || screen === "avatar") && (
            <PersonalityAndLanguageView
              section={screen}
              personalities={personalities}
              activePersonalityId={activePersonalityId}
              onSelectPersonality={setActivePersonalityId}
              onUpdateIntensity={(val) =>
                setPersonalities((prev) =>
                  prev.map((p) => (p.id === activePersonalityId ? { ...p, intensity: val } : p))
                )
              }
              onCreateCustomPersonality={(preset) => {
                const newPreset: PersonalityPreset = {
                  ...preset,
                  id: `custom-${Date.now()}`,
                  isCustom: true,
                };
                setPersonalities((prev) => [...prev, newPreset]);
                setActivePersonalityId(newPreset.id);
              }}
              onDeleteCustomPersonality={(id) => {
                setPersonalities((prev) => prev.filter((p) => p.id !== id));
                if (activePersonalityId === id) setActivePersonalityId("professional");
              }}
              activeLanguage={activeLanguage}
              onSelectLanguage={setActiveLanguage}
              rememberLanguageConsent={settings.rememberLanguageConsent}
              onToggleLanguageConsent={() =>
                setSettings((s) => ({ ...s, rememberLanguageConsent: !s.rememberLanguageConsent }))
              }
              avatarTheme={settings.avatarTheme}
              onSelectAvatarTheme={(theme) => setSettings((s) => ({ ...s, avatarTheme: theme }))}
              hologramGrid={settings.hologramGridOverlay}
              onToggleHologramGrid={() =>
                setSettings((s) => ({ ...s, hologramGridOverlay: !s.hologramGridOverlay }))
              }
            />
          )}

          {(screen === "device" || screen === "notifications") && (
            <DeviceAndToolsView
              section={screen}
              flashlightOn={flashlightOn}
              flashlightNote={flashlightNote}
              onToggleFlashlight={(on) => void handleToggleFlashlight(on)}
              battery={battery}
              network={network}
              onRefreshDiagnostics={() => void refreshDiagnostics()}
              offlineForced={settings.offlineModeForced}
              onToggleOfflineForced={() =>
                setSettings((s) => ({ ...s, offlineModeForced: !s.offlineModeForced }))
              }
              musicState={musicState}
              onMusicAction={(cmd) => handleMusicAction(cmd)}
              onSearchYouTube={(q) => {
                const url = q
                  ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
                  : "https://www.youtube.com";
                setPendingConfirmation({
                  id: `yt-${Date.now()}`,
                  title: "Open YouTube",
                  description: q ? `Search YouTube for "${q}"?` : "Open YouTube?",
                  actionLabel: "Open YouTube",
                  targetUrl: url,
                });
                setScreen("assistant");
              }}
              onOpenApp={(app) => {
                handleOpenApp(app);
                if (app !== "calculator" && app !== "music") {
                  setScreen("assistant");
                }
              }}
              reminders={reminders}
              onAddReminder={handleAddReminder}
              onDeleteReminder={(id) => setReminders((prev) => prev.filter((r) => r.id !== id))}
              timers={timers}
              onAddTimer={handleAddTimer}
              onToggleTimer={(id) =>
                setTimers((prev) => prev.map((t) => (t.id === id ? { ...t, running: !t.running } : t)))
              }
              onDeleteTimer={(id) => setTimers((prev) => prev.filter((t) => t.id !== id))}
              alarms={alarms}
              onAddAlarm={handleAddAlarm}
              onToggleAlarm={(id) =>
                setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)))
              }
              onDeleteAlarm={(id) => setAlarms((prev) => prev.filter((a) => a.id !== id))}
              onPrepareContact={(channel, recipient, msg, subj) => {
                handlePrepareContact(channel, recipient, msg, subj);
                setScreen("assistant");
              }}
              smartDevices={smartDevices}
              onToggleSmartDevice={(id) => {
                const target = smartDevices.find((d) => d.id === id);
                if (!target) return;
                if (target.requiresConfirmation) {
                  setPendingConfirmation({
                    id: `sh-${Date.now()}`,
                    title: `${target.isOn ? "Unlock" : "Lock"} ${target.name}`,
                    description: `Confirm changing security state for ${target.name} (${target.room})?`,
                    actionLabel: target.isOn ? "Confirm Unlock" : "Confirm Lock",
                    channel: "smarthome",
                  });
                  setSmartDevices((prev) =>
                    prev.map((d) => (d.id === id ? { ...d, isOn: !d.isOn } : d))
                  );
                } else {
                  setSmartDevices((prev) =>
                    prev.map((d) => (d.id === id ? { ...d, isOn: !d.isOn } : d))
                  );
                }
              }}
              notificationReaderEnabled={settings.notificationReaderEnabled}
              onToggleNotificationReader={() =>
                setSettings((s) => ({ ...s, notificationReaderEnabled: !s.notificationReaderEnabled }))
              }
              notificationPrivacyMode={settings.notificationPrivacyMode}
              onToggleNotificationPrivacyMode={() =>
                setSettings((s) => ({ ...s, notificationPrivacyMode: !s.notificationPrivacyMode }))
              }
              permittedApps={settings.permittedNotificationApps}
              onTogglePermittedApp={(app) =>
                setSettings((s) => ({
                  ...s,
                  permittedNotificationApps: s.permittedNotificationApps.includes(app)
                    ? s.permittedNotificationApps.filter((a) => a !== app)
                    : [...s.permittedNotificationApps, app],
                }))
              }
              notifications={notifications}
              onAddSampleNotification={() => {
                const samples = [
                  { app: "WhatsApp", sender: "Aarav", content: "Hey, are we still meeting at 6 PM?", sensitive: true },
                  { app: "Calendar", sender: "Calendar", content: "Project Sync in 15 minutes.", sensitive: false },
                  { app: "Gmail", sender: "Jagesh", content: "Updated PAME Android Phase 9 architecture notes.", sensitive: true },
                ];
                const pick = samples[notifications.length % samples.length];
                setNotifications((prev) => [
                  {
                    id: `notif-${Date.now()}`,
                    ...pick,
                    receivedAt: Date.now(),
                    readAloud: false,
                  },
                  ...prev,
                ]);
              }}
              onReadNotificationAloud={(item) => {
                const text =
                  settings.notificationPrivacyMode && item.sensitive
                    ? `Notification from ${item.app} by ${item.sender}. Content hidden by Privacy Mode.`
                    : `Notification from ${item.app} by ${item.sender}: ${item.content}`;
                void speakText(text);
              }}
              onClearNotifications={() => setNotifications([])}
            />
          )}

          {(screen === "memory" || screen === "history") && (
            <MemoryAndHistoryView
              section={screen}
              memories={memories}
              onAddMemory={(fact, category) =>
                setMemories((prev) => [
                  { id: `mem-${Date.now()}`, fact, category, createdAt: Date.now(), source: "user" },
                  ...prev,
                ])
              }
              onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
              onSummarizeActiveChat={handleSummarizeActiveChat}
              isSummarizing={isSummarizing}
              rememberContextConsent={settings.rememberContextConsent}
              onToggleContextConsent={() =>
                setSettings((s) => ({ ...s, rememberContextConsent: !s.rememberContextConsent }))
              }
              threads={threads}
              activeThreadId={activeThreadId}
              onOpenThread={(id) => {
                setActiveThreadId(id);
                setScreen("assistant");
              }}
              onDeleteThread={(id) => {
                setThreads((prev) => {
                  const next = prev.filter((t) => t.id !== id);
                  if (next.length === 0) {
                    const fresh: ConversationThread = {
                      id: `thread-${Date.now()}`,
                      title: "New Session",
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                      language: activeLanguage,
                      messages: [],
                    };
                    setActiveThreadId(fresh.id);
                    return [fresh];
                  }
                  if (activeThreadId === id) setActiveThreadId(next[0].id);
                  return next;
                });
              }}
              onClearAllThreads={() => {
                const fresh: ConversationThread = {
                  id: `thread-${Date.now()}`,
                  title: "New Session",
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                  language: activeLanguage,
                  messages: [],
                };
                setThreads([fresh]);
                setActiveThreadId(fresh.id);
              }}
            />
          )}

          {(screen === "privacy" ||
            screen === "onboarding" ||
            screen === "enrollment" ||
            screen === "backup" ||
            screen === "settings" ||
            screen === "about" ||
            screen === "kotlin") && (
            <PrivacyBackupVoiceView
              section={screen}
              settings={settings}
              onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
              voiceProfile={voiceProfile}
              onSaveVoiceProfile={(profile) => {
                setVoiceProfile(profile);
                setOwnerVerified(profile.enrolled ? true : null);
              }}
              onDeleteVoiceProfile={() => {
                setVoiceProfile({
                  enrolled: false,
                  ownerLabel: "Owner",
                  enrolledAt: 0,
                  sensitivity: 78,
                  featureVector: [],
                  consentAccepted: false,
                });
                setOwnerVerified(null);
              }}
              memoriesCount={memories.length}
              threadsCount={threads.length}
              onClearMemories={() => setMemories([])}
              onClearHistory={() => {
                const fresh: ConversationThread = {
                  id: `thread-${Date.now()}`,
                  title: "New Session",
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                  language: activeLanguage,
                  messages: [],
                };
                setThreads([fresh]);
                setActiveThreadId(fresh.id);
              }}
              onExportBackup={(opts) => {
                const payload: Record<string, unknown> = {
                  app: "PAME",
                  developer: "Jagesh Basumatary",
                  exportedAt: new Date().toISOString(),
                };
                if (opts.personality) {
                  payload.personalities = personalities;
                  payload.activePersonalityId = activePersonalityId;
                }
                if (opts.language) payload.activeLanguage = activeLanguage;
                if (opts.settings) payload.settings = settings;
                if (opts.memories) payload.memories = memories;
                if (opts.history) payload.threads = threads;
                if (opts.voiceProfile) payload.voiceProfile = voiceProfile;

                const blob = new Blob([JSON.stringify(payload, null, 2)], {
                  type: "application/json",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `pame-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              onImportBackup={(data, opts) => {
                if (data.app !== "PAME") {
                  return "Unrecognized backup format. Expected a PAME export file.";
                }
                if (opts.personality && Array.isArray(data.personalities)) {
                  setPersonalities(data.personalities as PersonalityPreset[]);
                  if (typeof data.activePersonalityId === "string") {
                    setActivePersonalityId(data.activePersonalityId);
                  }
                }
                if (opts.language && typeof data.activeLanguage === "string") {
                  setActiveLanguage(data.activeLanguage as LanguageCode);
                }
                if (opts.settings && data.settings && typeof data.settings === "object") {
                  setSettings({ ...DEFAULT_SETTINGS, ...(data.settings as Partial<PameSettings>) });
                }
                if (opts.memories && Array.isArray(data.memories)) {
                  setMemories(data.memories as MemoryItem[]);
                }
                if (opts.history && Array.isArray(data.threads) && data.threads.length > 0) {
                  const restored = data.threads as ConversationThread[];
                  setThreads(restored);
                  setActiveThreadId(restored[0].id);
                }
                return "Backup restored successfully to local device storage.";
              }}
              memories={memories}
              threads={threads}
            />
          )}
        </main>
      </div>
    </div>
  );
}
