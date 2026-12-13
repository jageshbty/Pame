export type OrbState = "idle" | "listening" | "thinking" | "speaking" | "stopped";

export type LanguageCode = "en" | "hi" | "hinglish" | "as" | "brx" | "ja";

export type AvatarTheme = "lotus-aura" | "violet-core" | "minimal-ring" | "hologram-mesh";

export type AppScreen =
  | "assistant"
  | "voice"
  | "personality"
  | "memory"
  | "history"
  | "language"
  | "device"
  | "enrollment"
  | "notifications"
  | "privacy"
  | "backup"
  | "avatar"
  | "onboarding"
  | "settings"
  | "about"
  | "kotlin";

export interface PersonalityPreset {
  id: string;
  name: string;
  tagline: string;
  description: string;
  intensity: number; // 0-100
  customTone?: string;
  ttsStyle: string;
  isCustom?: boolean;
}

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  bcp47: string;
  sttSupport: string;
  ttsSupport: string;
  limitationNote?: string;
  sampleGreeting: string;
}

export interface ToolCallBadge {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: "executed" | "needs_confirmation" | "unsupported" | "queued";
  summary: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: number;
  language: LanguageCode;
  personalityId: string;
  isOffline?: boolean;
  toolCalls?: ToolCallBadge[];
}

export interface ConversationThread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  language: LanguageCode;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  fact: string;
  category: "preference" | "project" | "routine" | "note";
  createdAt: number;
  source: "user" | "pame_suggested";
}

export interface ReminderItem {
  id: string;
  title: string;
  timeLabel: string;
  triggerAt: number;
  completed: boolean;
}

export interface TimerItem {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
}

export interface AlarmItem {
  id: string;
  time24: string;
  label: string;
  enabled: boolean;
}

export interface NotificationItem {
  id: string;
  app: string;
  sender: string;
  content: string;
  receivedAt: number;
  sensitive: boolean;
  readAloud: boolean;
}

export interface VoiceEnrollmentProfile {
  enrolled: boolean;
  ownerLabel: string;
  enrolledAt: number;
  sensitivity: number; // 0-100
  // Local acoustic feature signature (spectral centroid, ZCR, RMS band profile)
  featureVector: number[];
  consentAccepted: boolean;
}

export interface SmartHomeDevice {
  id: string;
  name: string;
  room: string;
  type: "light" | "plug" | "thermostat" | "lock";
  isOn: boolean;
  level?: number;
  requiresConfirmation: boolean;
}

export interface PendingConfirmation {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  channel?: "call" | "whatsapp" | "email" | "smarthome" | "memory";
  targetUrl?: string;
  onConfirmPayload?: Record<string, unknown>;
}

export interface PameSettings {
  aiProvider: "gemini" | "offline-local";
  geminiModel: "gemini-4-hydrogen" | "gemini-3.5-flash-lite";
  ttsEngine: "gemini-tts" | "browser-tts";
  ttsVoice: "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";
  speechRate: number; // 0.7 - 1.5
  wakeWordEnabled: boolean;
  wakeWordPhrase: string;
  offlineModeForced: boolean;
  notificationReaderEnabled: boolean;
  notificationPrivacyMode: boolean;
  permittedNotificationApps: string[];
  rememberLanguageConsent: boolean;
  rememberContextConsent: boolean;
  avatarTheme: AvatarTheme;
  hologramGridOverlay: boolean;
  lowBatteryAlertThreshold: number;
}

export const BUILTIN_PERSONALITIES: PersonalityPreset[] = [
  {
    id: "tsundere",
    name: "Tsundere",
    tagline: "Stubborn wit with reluctant care",
    description: "Playful teasing, sharp comebacks, occasional sarcasm, yet genuinely helpful beneath the attitude.",
    intensity: 70,
    ttsStyle: "Playful, slightly haughty yet caring young AI assistant with crisp comedic timing",
  },
  {
    id: "funny",
    name: "Funny",
    tagline: "Witty jokes and lighthearted banter",
    description: "Humorous, entertaining, creative analogies, and lively reactions without losing clarity.",
    intensity: 75,
    ttsStyle: "Upbeat, witty, cheerful conversational companion with natural comedic warmth",
  },
  {
    id: "romantic",
    name: "Romantic",
    tagline: "Warm, gentle, emotionally supportive",
    description: "Affectionate conversational tone, sweet expressions, calm encouragement with healthy boundaries.",
    intensity: 65,
    ttsStyle: "Warm, soft, affectionate, soothing conversational companion",
  },
  {
    id: "professional",
    name: "Professional",
    tagline: "Focused, crisp, productivity-first",
    description: "Clear, polite, structured, minimal jokes—ideal for engineering, planning, and deep work.",
    intensity: 80,
    ttsStyle: "Calm, articulate, composed, intelligent assistant",
  },
];

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    bcp47: "en-IN",
    sttSupport: "Native Web Speech + Gemini 3.5 Transcribe",
    ttsSupport: "Gemini 3.8 TTS + Native Browser Voices",
    sampleGreeting: "Hey! I'm PAME. Ready whenever you are.",
  },
  {
    code: "hinglish",
    name: "Hinglish",
    nativeName: "Hinglish",
    bcp47: "en-IN",
    sttSupport: "Indian English / Hindi hybrid recognition + Gemini Transcribe",
    ttsSupport: "Gemini 3.8 TTS (Indian conversational cadence) + en-IN fallback",
    sampleGreeting: "Arrey batao, aaj kya plan hai? Main ready hoon!",
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    bcp47: "hi-IN",
    sttSupport: "Native hi-IN Speech Recognition + Gemini 3.5 Transcribe",
    ttsSupport: "Gemini 3.8 TTS + Native hi-IN Browser Voice",
    sampleGreeting: "नमस्ते! मैं PAME हूँ — बताइए आज किस चीज़ में मदद करूँ?",
  },
  {
    code: "brx",
    name: "Bodo",
    nativeName: "बड़ो / Boro",
    bcp47: "hi-IN",
    sttSupport: "Gemini 3.5 Audio Transcription (Bodo-aware) + Devanagari fallback",
    ttsSupport: "Gemini 3.8 TTS / closest Devanagari phonetic voice fallback",
    limitationNote:
      "Android and browser engines rarely provide dedicated native Bodo (brx) STT/TTS models. PAME uses Gemini 3.5 audio transcription for spoken Bodo and falls back to Devanagari/Hindi phonetics when offline—never silently translating your Bodo away.",
    sampleGreeting: "खुलुमबाय! आं PAME — नोंथांनि मा मदद नांगौ?",
  },
  {
    code: "as",
    name: "Assamese",
    nativeName: "অসমীয়া",
    bcp47: "as-IN",
    sttSupport: "Gemini 3.5 Audio Transcription + Regional fallback",
    ttsSupport: "Gemini 3.8 TTS + Regional Indic phonetic fallback",
    limitationNote:
      "Browser SpeechRecognition has inconsistent native Assamese (as-IN) support across devices. PAME automatically routes voice clips through Gemini 3.5 Transcribe when online.",
    sampleGreeting: "নমস্কাৰ! মই PAME — আজি কি সহায় কৰোঁ কওক।",
  },
  {
    code: "ja",
    name: "Japanese",
    nativeName: "日本語",
    bcp47: "ja-JP",
    sttSupport: "Native ja-JP Speech Recognition + Gemini 3.5 Transcribe",
    ttsSupport: "Gemini 3.8 TTS + Native ja-JP Browser Voice",
    sampleGreeting: "こんにちは！PAMEです。今日はどんなお手伝いをしましょうか？",
  },
];

export const DEFAULT_SETTINGS: PameSettings = {
  aiProvider: "gemini",
  geminiModel: "gemini-4-hydrogen",
  ttsEngine: "gemini-tts",
  ttsVoice: "Kore",
  speechRate: 1.0,
  wakeWordEnabled: false,
  wakeWordPhrase: "Hey PAME",
  offlineModeForced: false,
  notificationReaderEnabled: false,
  notificationPrivacyMode: true,
  permittedNotificationApps: ["WhatsApp", "Messages", "Calendar", "Gmail"],
  rememberLanguageConsent: true,
  rememberContextConsent: true,
  avatarTheme: "lotus-aura",
  hologramGridOverlay: false,
  lowBatteryAlertThreshold: 20,
};
