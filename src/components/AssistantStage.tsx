import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  AudioLines,
  BatteryCharging,
  Check,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { PameOrb } from "./PameOrb";
import {
  AvatarTheme,
  ChatMessage,
  LanguageCode,
  OrbState,
  PendingConfirmation,
  PersonalityPreset,
  SUPPORTED_LANGUAGES,
} from "../types/pame";

interface AssistantStageProps {
  orbState: OrbState;
  audioLevel: number;
  avatarTheme: AvatarTheme;
  hologramGrid: boolean;
  messages: ChatMessage[];
  activePersonality: PersonalityPreset;
  activeLanguage: LanguageCode;
  isVoiceMode: boolean;
  onToggleVoiceMode: (v: boolean) => void;
  isOffline: boolean;
  batteryPct: number | null;
  isCharging: boolean | null;
  isEmergencyStopped: boolean;
  onEmergencyStop: () => void;
  onResumeAssistant: () => void;
  onSendMessage: (text: string) => void;
  isMicRecording: boolean;
  micMode: "speech-api" | "gemini-audio";
  onChangeMicMode: (mode: "speech-api" | "gemini-audio") => void;
  onToggleMic: () => void;
  onStopSpeaking: () => void;
  wakeWordEnabled: boolean;
  wakeWordPhrase: string;
  ownerVerified: boolean | null;
  pendingConfirmation: PendingConfirmation | null;
  onResolveConfirmation: (approved: boolean) => void;
  errorBanner: string | null;
  onDismissError: () => void;
  autoSpeakReplies: boolean;
  onToggleAutoSpeak: () => void;
  onSpeakMessage: (text: string) => void;
}

const QUICK_PROMPTS: Array<{ label: string; prompt: string }> = [
  { label: "Check battery", prompt: "What is my battery status and internet connectivity?" },
  { label: "Bodo greeting", prompt: "खुलुमबाय PAME! नोंथाङा मा खालामदों?" },
  { label: "Hinglish chat", prompt: "Arrey PAME, aaj ka mood kaisa hai? Ek quick productivity tip do!" },
  { label: "Start 2m timer", prompt: "Set a focus timer for 2 minutes." },
  { label: "Flashlight on", prompt: "Turn on the flashlight." },
];

export function AssistantStage({
  orbState,
  audioLevel,
  avatarTheme,
  hologramGrid,
  messages,
  activePersonality,
  activeLanguage,
  isVoiceMode,
  onToggleVoiceMode,
  isOffline,
  batteryPct,
  isCharging,
  isEmergencyStopped,
  onEmergencyStop,
  onResumeAssistant,
  onSendMessage,
  isMicRecording,
  micMode,
  onChangeMicMode,
  onToggleMic,
  onStopSpeaking,
  wakeWordEnabled,
  wakeWordPhrase,
  ownerVerified,
  pendingConfirmation,
  onResolveConfirmation,
  errorBanner,
  onDismissError,
  autoSpeakReplies,
  onToggleAutoSpeak,
  onSpeakMessage,
}: AssistantStageProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, orbState]);

  const langInfo = SUPPORTED_LANGUAGES.find((l) => l.code === activeLanguage) || SUPPORTED_LANGUAGES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isEmergencyStopped) return;
    onSendMessage(input.trim());
    setInput("");
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Compact Live Context Strip (Zero-pill unboxed metadata) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/[0.08] bg-[#09090F]">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <span className="font-medium text-zinc-200">{activePersonality.name}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{activePersonality.intensity}% intensity</span>
          <span aria-hidden="true">·</span>
          <span>{langInfo.nativeName}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            {isOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-300">Offline Local Mode</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-violet-400" />
                <span>Online</span>
              </>
            )}
          </span>
          {batteryPct !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <BatteryCharging className="w-3.5 h-3.5 text-zinc-400" />
                {batteryPct}%{isCharging ? " Charging" : ""}
              </span>
            </>
          )}
          {wakeWordEnabled && !isEmergencyStopped && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-violet-300">Wake word active ({wakeWordPhrase})</span>
            </>
          )}
          {ownerVerified !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className={ownerVerified ? "text-emerald-300" : "text-amber-300"}>
                {ownerVerified ? "Owner voice matched" : "Unrecognized voice"}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleAutoSpeak}
            aria-label={autoSpeakReplies ? "Mute automatic voice replies" : "Enable automatic voice replies"}
            className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {autoSpeakReplies ? <Volume2 className="w-3.5 h-3.5 text-violet-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
            <span>{autoSpeakReplies ? "Voice On" : "Voice Muted"}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleVoiceMode(!isVoiceMode)}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isVoiceMode
                ? "bg-violet-600 text-white"
                : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]"
            }`}
          >
            {isVoiceMode ? "Chat + Orb View" : "Voice Focus"}
          </button>
        </div>
      </div>

      {/* Emergency Stopped State Banner */}
      {isEmergencyStopped && (
        <div className="mx-4 mt-3 p-4 rounded-2xl bg-red-950/40 border border-red-500/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-200">Emergency Stop Active</p>
              <p className="text-xs text-red-300/80 mt-0.5">
                All microphone capture, audio playback, wake-word listening, and active AI requests have been halted.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onResumeAssistant}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart PAME</span>
          </button>
        </div>
      )}

      {/* Error Recovery Banner */}
      {errorBanner && (
        <div className="mx-4 mt-3 p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="p-1.5 rounded-lg text-amber-300 hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending Sensitive Action Confirmation Card */}
      {pendingConfirmation && (
        <div className="mx-4 mt-3 p-4 rounded-2xl bg-[#13111E] border border-violet-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-white">{pendingConfirmation.title}</p>
            <p className="text-xs text-zinc-300 mt-1">{pendingConfirmation.description}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onResolveConfirmation(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-white/10 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onResolveConfirmation(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>{pendingConfirmation.actionLabel}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area: Voice Focus OR Split Orb + Conversation */}
      {isVoiceMode ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-6 text-center overflow-y-auto">
          <PameOrb
            state={orbState}
            audioLevel={audioLevel}
            theme={avatarTheme}
            hologramGrid={hologramGrid}
            size={280}
            onClick={onToggleMic}
          />

          <p className="mt-4 max-w-lg text-sm text-zinc-300 leading-relaxed">
            {messages.length > 0 && messages[messages.length - 1].role === "model"
              ? messages[messages.length - 1].text
              : langInfo.sampleGreeting}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onToggleMic}
              disabled={isEmergencyStopped}
              className={`min-h-[48px] px-6 py-3 rounded-2xl text-sm font-semibold inline-flex items-center gap-2.5 transition-all whitespace-nowrap ${
                isMicRecording
                  ? "bg-red-600 hover:bg-red-500 text-white"
                  : "bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-40"
              }`}
            >
              {isMicRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              <span>{isMicRecording ? "Stop Listening" : "Tap to Speak"}</span>
            </button>

            {orbState === "speaking" && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="min-h-[48px] px-5 py-3 rounded-2xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-sm font-medium text-zinc-200 inline-flex items-center gap-2"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Interrupt Speech</span>
              </button>
            )}
          </div>

          <div className="mt-5 flex items-center gap-2 text-xs text-zinc-400">
            <span>Voice Input Engine:</span>
            <button
              type="button"
              onClick={() => onChangeMicMode(micMode === "speech-api" ? "gemini-audio" : "speech-api")}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-zinc-200 font-medium transition-colors"
            >
              {micMode === "gemini-audio" ? "Gemini 3.5 Audio Transcribe (Best for Bodo)" : "Browser Live Speech-to-Text"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Left / Top Orb Presence Column */}
          <div className="lg:w-72 xl:w-80 shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col items-center justify-center p-4 lg:p-6 bg-[#07070C]">
            <PameOrb
              state={orbState}
              audioLevel={audioLevel}
              theme={avatarTheme}
              hologramGrid={hologramGrid}
              size={180}
              onClick={onToggleMic}
            />

            <div className="mt-4 w-full space-y-2">
              <button
                type="button"
                onClick={onToggleMic}
                disabled={isEmergencyStopped}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  isMicRecording
                    ? "bg-red-600 hover:bg-red-500 text-white"
                    : "bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-40"
                }`}
              >
                {isMicRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isMicRecording ? "Stop Mic" : "Speak to PAME"}</span>
              </button>

              {orbState === "speaking" && (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-2"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Interrupt Speech</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onChangeMicMode(micMode === "speech-api" ? "gemini-audio" : "speech-api")}
                className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-[11px] text-zinc-400 hover:text-zinc-200 inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <AudioLines className="w-3.5 h-3.5 text-violet-400" />
                <span>{micMode === "gemini-audio" ? "Mic: Gemini Audio (Bodo Ready)" : "Mic: Browser Speech API"}</span>
              </button>
            </div>
          </div>

          {/* Conversation Stream */}
          <div className="flex-1 min-h-0 flex flex-col">
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-8">
                  <h2 className="text-xl font-semibold text-white tracking-tight text-balance">
                    {langInfo.sampleGreeting}
                  </h2>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                    I&apos;m PAME, your personal AI assistant crafted by Jagesh Basumatary. Ask anything in{" "}
                    {langInfo.name}, trigger device actions, or switch my personality anytime.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    {QUICK_PROMPTS.map((qp) => (
                      <button
                        key={qp.label}
                        type="button"
                        disabled={isEmergencyStopped}
                        onClick={() => onSendMessage(qp.prompt)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-violet-500/15 border border-white/[0.08] hover:border-violet-500/40 text-xs font-medium text-zinc-200 transition-colors"
                      >
                        {qp.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-violet-600/25 border border-violet-500/30 text-zinc-100"
                          : "bg-[#0E0E17] border border-white/[0.08] text-zinc-100"
                      }`}
                    >
                      {msg.text}
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-white/[0.08] space-y-1 text-xs text-violet-300">
                          {msg.toolCalls.map((tc) => (
                            <div key={tc.id} className="flex items-center justify-between gap-3">
                              <span className="font-mono">{tc.name}</span>
                              <span className="text-zinc-400">{tc.summary}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-zinc-500 px-1">
                      <span>{msg.role === "user" ? "You" : "PAME"}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      {msg.isOffline && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-400">Offline Local</span>
                        </>
                      )}
                      {msg.role === "model" && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onSpeakMessage(msg.text)}
                            className="text-violet-400 hover:text-violet-300 font-medium"
                          >
                            Read aloud
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {orbState === "thinking" && (
                <div className="flex items-start">
                  <div className="rounded-2xl px-4 py-3 bg-[#0E0E17] border border-white/[0.08] text-xs text-violet-300">
                    PAME is thinking...
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Input Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-3 sm:p-4 border-t border-white/[0.08] bg-[#08080D] flex items-center gap-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isEmergencyStopped}
                placeholder={
                  isEmergencyStopped
                    ? "PAME is stopped — press Restart PAME to resume"
                    : `Message PAME in ${langInfo.name}...`
                }
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#11111B] border border-white/[0.08] focus:border-violet-500 focus:outline-none text-sm text-white placeholder:text-zinc-500 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={onEmergencyStop}
                disabled={isEmergencyStopped}
                title="Emergency Stop"
                aria-label="Emergency Stop"
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/30 text-red-300 inline-flex items-center justify-center transition-colors disabled:opacity-30 shrink-0"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
              <button
                type="submit"
                disabled={!input.trim() || isEmergencyStopped}
                aria-label="Send message"
                className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
