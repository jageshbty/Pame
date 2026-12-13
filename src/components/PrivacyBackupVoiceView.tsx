import { useEffect, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  FileUp,
  Info,
  Mic,
  MicOff,
  Shield,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import {
  compareVoiceVectors,
  extractAcousticFeatureVector,
} from "../services/deviceEngine";
import { ANDROID_PHASES, KOTLIN_MODULES } from "../services/kotlinModules";
import {
  ConversationThread,
  MemoryItem,
  PameSettings,
  VoiceEnrollmentProfile,
} from "../types/pame";

interface PrivacyBackupVoiceViewProps {
  section: "privacy" | "onboarding" | "enrollment" | "backup" | "settings" | "about" | "kotlin";
  settings: PameSettings;
  onUpdateSettings: (patch: Partial<PameSettings>) => void;
  voiceProfile: VoiceEnrollmentProfile;
  onSaveVoiceProfile: (profile: VoiceEnrollmentProfile) => void;
  onDeleteVoiceProfile: () => void;
  memoriesCount: number;
  threadsCount: number;
  onClearMemories: () => void;
  onClearHistory: () => void;
  onExportBackup: (options: {
    personality: boolean;
    language: boolean;
    settings: boolean;
    memories: boolean;
    history: boolean;
    voiceProfile: boolean;
  }) => void;
  onImportBackup: (
    jsonData: Record<string, unknown>,
    options: {
      personality: boolean;
      language: boolean;
      settings: boolean;
      memories: boolean;
      history: boolean;
    }
  ) => string;
  memories: MemoryItem[];
  threads: ConversationThread[];
}

export function PrivacyBackupVoiceView({
  section,
  settings,
  onUpdateSettings,
  voiceProfile,
  onSaveVoiceProfile,
  onDeleteVoiceProfile,
  memoriesCount,
  threadsCount,
  onClearMemories,
  onClearHistory,
  onExportBackup,
  onImportBackup,
}: PrivacyBackupVoiceViewProps) {
  const [permStates, setPermStates] = useState<{
    mic: string;
    camera: string;
    notifications: string;
  }>({ mic: "checking", camera: "checking", notifications: "checking" });

  // Voice enrollment state
  const [consentChecked, setConsentChecked] = useState(voiceProfile.consentAccepted);
  const [ownerLabel, setOwnerLabel] = useState(voiceProfile.ownerLabel || "Owner");
  const [recState, setRecState] = useState<"idle" | "enrolling" | "verifying">("idle");
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  // Backup checkboxes
  const [bkPersonality, setBkPersonality] = useState(true);
  const [bkLanguage, setBkLanguage] = useState(true);
  const [bkSettings, setBkSettings] = useState(true);
  const [bkMemories, setBkMemories] = useState(true);
  const [bkHistory, setBkHistory] = useState(true);
  const [bkVoice, setBkVoice] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<string | null>(null);

  // Kotlin studio state
  const [selectedKotlinId, setSelectedKotlinId] = useState(KOTLIN_MODULES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const refreshPermissions = async () => {
    let mic = "prompt";
    let camera = "prompt";
    try {
      if (navigator.permissions?.query) {
        const m = await navigator.permissions.query({ name: "microphone" as PermissionName });
        mic = m.state;
        const c = await navigator.permissions.query({ name: "camera" as PermissionName });
        camera = c.state;
      }
    } catch {
      mic = "browser-managed";
      camera = "browser-managed";
    }
    const notif = "Notification" in window ? Notification.permission : "unsupported";
    setPermStates({ mic, camera, notifications: notif });
  };

  useEffect(() => {
    if (section === "privacy" || section === "onboarding") {
      void refreshPermissions();
    }
  }, [section]);

  const requestMicPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      await refreshPermissions();
    } catch {
      await refreshPermissions();
    }
  };

  const requestCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      await refreshPermissions();
    } catch {
      await refreshPermissions();
    }
  };

  const requestNotifPermission = async () => {
    if ("Notification" in window) {
      await Notification.requestPermission();
      await refreshPermissions();
    }
  };

  const startVoiceCapture = async (mode: "enrolling" | "verifying") => {
    if (mode === "enrolling" && !consentChecked) {
      setVoiceFeedback("Please review and check explicit consent before enrolling your voice.");
      return;
    }
    setVoiceFeedback(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      mediaRecorderRef.current = recorder;
      setRecState(mode);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecState("idle");
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        try {
          const vector = await extractAcousticFeatureVector(blob);
          if (mode === "enrolling") {
            onSaveVoiceProfile({
              enrolled: true,
              ownerLabel: ownerLabel.trim() || "Owner",
              enrolledAt: Date.now(),
              sensitivity: voiceProfile.sensitivity || 78,
              featureVector: vector,
              consentAccepted: true,
            });
            setVoiceFeedback(
              "Owner voice signature enrolled locally. Raw audio was discarded; only the compact acoustic vector is stored on this device."
            );
          } else {
            const score = compareVoiceVectors(voiceProfile.featureVector, vector);
            const threshold = 0.65 + (voiceProfile.sensitivity / 100) * 0.25;
            const matched = score >= threshold;
            setVoiceFeedback(
              matched
                ? `Voice matched ${voiceProfile.ownerLabel} (similarity ${(score * 100).toFixed(1)}% vs threshold ${(threshold * 100).toFixed(1)}%). Personalization enabled.`
                : `Speaker unrecognized (similarity ${(score * 100).toFixed(1)}% below threshold ${(threshold * 100).toFixed(1)}%). Standard guest personalization applied.`
            );
          }
        } catch {
          setVoiceFeedback("Could not decode audio sample. Please speak clearly for 2-3 seconds and try again.");
        }
      };

      recorder.start();
      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      }, 3200);
    } catch {
      setRecState("idle");
      setVoiceFeedback("Microphone access was denied or unavailable.");
    }
  };

  if (section === "privacy") {
    return (
      <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-6 overflow-y-auto h-full">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">Privacy Dashboard</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Full visibility into permissions, local storage, microphone activity, and external Gemini requests.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshPermissions()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-zinc-200"
          >
            Refresh Status
          </button>
        </div>

        {/* Permission Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-2">
            <p className="text-sm font-semibold text-white">Microphone Access</p>
            <p className="text-xs text-violet-300 font-mono">{permStates.mic}</p>
            <p className="text-xs text-zinc-400">
              Only active when you tap Speak, run Voice Enrollment, or explicitly turn on Wake-Word listening.
            </p>
            <button
              type="button"
              onClick={() => void requestMicPermission()}
              className="mt-2 min-h-[38px] px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white"
            >
              Verify / Request Mic
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-2">
            <p className="text-sm font-semibold text-white">Camera / Flashlight</p>
            <p className="text-xs text-violet-300 font-mono">{permStates.camera}</p>
            <p className="text-xs text-zinc-400">
              Used strictly when toggling hardware camera torch; no photos or video are ever recorded or uploaded.
            </p>
            <button
              type="button"
              onClick={() => void requestCameraPermission()}
              className="mt-2 min-h-[38px] px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white"
            >
              Verify Camera Access
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-2">
            <p className="text-sm font-semibold text-white">Local Alerts &amp; Notifications</p>
            <p className="text-xs text-violet-300 font-mono">{permStates.notifications}</p>
            <p className="text-xs text-zinc-400">
              Used for scheduled reminders, timers, and optional notification reader summaries.
            </p>
            <button
              type="button"
              onClick={() => void requestNotifPermission()}
              className="mt-2 min-h-[38px] px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white"
            >
              Enable Notifications
            </button>
          </div>
        </div>

        {/* Data Flow Transparency */}
        <div className="p-5 rounded-2xl bg-[#0C0C14] border border-white/[0.08] space-y-4">
          <h2 className="text-sm font-semibold text-white">Local Storage vs External AI Transmission</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-zinc-300 leading-relaxed">
            <div className="p-4 rounded-xl bg-[#11111B] border border-white/[0.06] space-y-1.5">
              <p className="font-semibold text-white">Stored Locally Only (Your Device)</p>
              <p>· Personality presets &amp; intensity ({settings.rememberLanguageConsent ? "Saved" : "Session only"})</p>
              <p>· Approved memories ({memoriesCount} items)</p>
              <p>· Conversation history ({threadsCount} threads)</p>
              <p>· Owner voice vector ({voiceProfile.enrolled ? "Enrolled locally" : "Not enrolled"})</p>
              <p>· Reminders, timers, alarms, and backup settings</p>
            </div>
            <div className="p-4 rounded-xl bg-[#11111B] border border-white/[0.06] space-y-1.5">
              <p className="font-semibold text-white">Sent to PAME Server Mediator (Online Mode)</p>
              <p>· Active chat prompt + recent context turns when online</p>
              <p>· Approved memories only when context consent is enabled</p>
              <p>· Audio clips only when using Gemini Audio Transcribe</p>
              <p>· Gemini API keys stay strictly on server—never in browser or APK</p>
            </div>
          </div>
        </div>

        {/* Quick Privacy Wipe Controls */}
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-white">Data &amp; Voice Wipe Controls</p>
            <p className="text-xs text-zinc-400 mt-0.5">Immediately delete stored local data without leaving remnants.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClearMemories}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-red-950/50 hover:text-red-300 text-xs font-medium text-zinc-200"
            >
              Delete All Memories ({memoriesCount})
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-red-950/50 hover:text-red-300 text-xs font-medium text-zinc-200"
            >
              Clear Conversations ({threadsCount})
            </button>
            {voiceProfile.enrolled && (
              <button
                type="button"
                onClick={onDeleteVoiceProfile}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-950/40 border border-red-500/30 text-xs font-semibold text-red-300"
              >
                Delete Voice Enrollment
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (section === "onboarding") {
    return (
      <div className="p-5 sm:p-8 max-w-4xl mx-auto space-y-6 overflow-y-auto h-full">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Permissions Onboarding</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            PAME only requests permissions you explicitly approve. Every optional feature works transparently.
          </p>
        </div>

        <div className="space-y-3">
          {[
            {
              title: "Microphone (Voice Assistant & Wake Word)",
              desc: "Required for speaking with PAME, Bodo/Assamese audio transcription, and optional owner voice enrollment.",
              status: permStates.mic,
              onRequest: requestMicPermission,
            },
            {
              title: "Camera (Flashlight Torch Only)",
              desc: "Used only to toggle hardware LED torch if supported by your device.",
              status: permStates.camera,
              onRequest: requestCameraPermission,
            },
            {
              title: "Notifications (Timers, Alarms & Reminders)",
              desc: "Allows PAME to alert you when a reminder or countdown finishes.",
              status: permStates.notifications,
              onRequest: requestNotifPermission,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                <p className="text-xs text-zinc-400 mt-1">{item.desc}</p>
                <p className="text-[11px] text-violet-300 font-mono mt-1.5">Current state: {item.status}</p>
              </div>
              <button
                type="button"
                onClick={() => void item.onRequest()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white shrink-0"
              >
                Grant Permission
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === "enrollment") {
    return (
      <div className="p-5 sm:p-8 max-w-4xl mx-auto space-y-6 overflow-y-auto h-full">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Owner Voice Enrollment</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Personalize PAME to recognize your voice profile locally. Raw voice recordings are never uploaded or backed up by default.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Security Notice: Voice recognition is a convenience personalization feature, not foolproof authentication. Sensitive device actions on Android still require device lock / biometric authentication.
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white">
                Status: {voiceProfile.enrolled ? `Enrolled (${voiceProfile.ownerLabel})` : "Not Enrolled"}
              </p>
              {voiceProfile.enrolled && (
                <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                  Enrolled {new Date(voiceProfile.enrolledAt).toLocaleString()} · Vector dims:{" "}
                  {voiceProfile.featureVector.length}
                </p>
              )}
            </div>
            {voiceProfile.enrolled && (
              <button
                type="button"
                onClick={onDeleteVoiceProfile}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-950/40 border border-red-500/30 text-xs font-semibold text-red-300 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Enrollment</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={ownerLabel}
              onChange={(e) => setOwnerLabel(e.target.value)}
              placeholder="Owner display name (e.g. Jagesh)"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#131320] border border-white/[0.08] text-sm text-white"
            />
            <div className="flex flex-col justify-center">
              <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>Recognition Sensitivity</span>
                <span className="font-mono text-violet-300 tabular-nums">{voiceProfile.sensitivity}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={95}
                value={voiceProfile.sensitivity}
                onChange={(e) =>
                  onSaveVoiceProfile({
                    ...voiceProfile,
                    sensitivity: Number(e.target.value),
                  })
                }
                className="w-full accent-violet-500"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-violet-500"
            />
            <span>
              I give explicit consent to capture a 3-second voice sample and store a local acoustic vector on this device for owner personalization.
            </span>
          </label>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={recState !== "idle"}
              onClick={() => void startVoiceCapture("enrolling")}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-2"
            >
              {recState === "enrolling" ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{recState === "enrolling" ? "Recording 3s sample..." : "Enroll Owner Voice (3s)"}</span>
            </button>

            {voiceProfile.enrolled && (
              <button
                type="button"
                disabled={recState !== "idle"}
                onClick={() => void startVoiceCapture("verifying")}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] disabled:opacity-50 text-xs font-semibold text-white"
              >
                {recState === "verifying" ? "Listening 3s..." : "Test Voice Verification"}
              </button>
            )}
          </div>

          {voiceFeedback && (
            <p className="p-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-zinc-200">
              {voiceFeedback}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (section === "backup") {
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as Record<string, unknown>;
          const msg = onImportBackup(parsed, {
            personality: bkPersonality,
            language: bkLanguage,
            settings: bkSettings,
            memories: bkMemories,
            history: bkHistory,
          });
          setRestoreStatus(msg);
        } catch {
          setRestoreStatus("Invalid backup JSON file. Nothing was modified.");
        }
      };
      reader.readAsText(file);
    };

    return (
      <div className="p-5 sm:p-8 max-w-4xl mx-auto space-y-6 overflow-y-auto h-full">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Backup &amp; Restore</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            User-controlled local JSON export and selective restore. Backups are never uploaded automatically.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <h2 className="text-sm font-semibold text-white">Select Data Categories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-300">
            {[
              { label: "Personality presets & intensity", checked: bkPersonality, set: setBkPersonality },
              { label: "Preferred language settings", checked: bkLanguage, set: setBkLanguage },
              { label: "General & TTS settings", checked: bkSettings, set: setBkSettings },
              { label: "Approved long-term memories", checked: bkMemories, set: setBkMemories },
              { label: "Conversation history threads", checked: bkHistory, set: setBkHistory },
              { label: "Owner voice vector (excluded by default)", checked: bkVoice, set: setBkVoice },
            ].map((opt) => (
              <label key={opt.label} className="flex items-center gap-2.5 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) => opt.set(e.target.checked)}
                  className="w-4 h-4 accent-violet-500"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                onExportBackup({
                  personality: bkPersonality,
                  language: bkLanguage,
                  settings: bkSettings,
                  memories: bkMemories,
                  history: bkHistory,
                  voiceProfile: bkVoice,
                })
              }
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export Backup (.json)</span>
            </button>

            <label className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Restore from Backup File</span>
              <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {restoreStatus && (
            <p className="p-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-violet-200 flex items-center gap-2">
              <FileUp className="w-4 h-4 shrink-0" />
              <span>{restoreStatus}</span>
            </p>
          )}
        </div>
      </div>
    );
  }

  if (section === "settings") {
    return (
      <div className="p-5 sm:p-8 max-w-4xl mx-auto space-y-6 overflow-y-auto h-full">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">General, AI Provider &amp; Voice Settings</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Configure modular AI brain providers, Gemini voice synthesis, speech speed, and optional wake-word activation.
          </p>
        </div>

        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
            <h2 className="text-sm font-semibold text-white">AI Provider &amp; Model</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Active AI Provider</label>
                <select
                  value={settings.aiProvider}
                  onChange={(e) =>
                    onUpdateSettings({ aiProvider: e.target.value as PameSettings["aiProvider"] })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
                >
                  <option value="gemini">Google Gemini (Server-Mediated)</option>
                  <option value="offline-local">Local Offline Command Engine Only</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Gemini Model</label>
                <select
                  value={settings.geminiModel}
                  onChange={(e) =>
                    onUpdateSettings({ geminiModel: e.target.value as PameSettings["geminiModel"] })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
                >
                  <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Balanced Speed &amp; Reasoning)</option>
                  <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Ultra-Low Latency)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
            <h2 className="text-sm font-semibold text-white">Speech Output (TTS)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Voice Synthesis Engine</label>
                <select
                  value={settings.ttsEngine}
                  onChange={(e) =>
                    onUpdateSettings({ ttsEngine: e.target.value as PameSettings["ttsEngine"] })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
                >
                  <option value="gemini-tts">Gemini 3.8 Neural TTS (Expressive Personality)</option>
                  <option value="browser-tts">Device Browser SpeechSynthesis (Zero Latency / Offline)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Gemini Voice Persona</label>
                <select
                  value={settings.ttsVoice}
                  onChange={(e) =>
                    onUpdateSettings({ ttsVoice: e.target.value as PameSettings["ttsVoice"] })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
                >
                  <option value="Kore">Kore (Warm &amp; Expressive)</option>
                  <option value="Zephyr">Zephyr (Bright &amp; Conversational)</option>
                  <option value="Puck">Puck (Playful &amp; Quick)</option>
                  <option value="Charon">Charon (Deep &amp; Composed)</option>
                  <option value="Fenrir">Fenrir (Crisp &amp; Direct)</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>Speech Playback Speed</span>
                <span className="font-mono text-violet-300 tabular-nums">{settings.speechRate.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.45}
                step={0.05}
                value={settings.speechRate}
                onChange={(e) => onUpdateSettings({ speechRate: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-white">Optional Wake-Word Activation</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Listens actively only while toggled on (indicated openly in the assistant header). Default phrase: &ldquo;Hey PAME&rdquo;.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ wakeWordEnabled: !settings.wakeWordEnabled })}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold shrink-0 ${
                  settings.wakeWordEnabled ? "bg-violet-600 text-white" : "bg-white/[0.08] text-zinc-300"
                }`}
              >
                {settings.wakeWordEnabled ? "Listening On" : "Disabled"}
              </button>
            </div>
            <input
              type="text"
              value={settings.wakeWordPhrase}
              onChange={(e) => onUpdateSettings({ wakeWordPhrase: e.target.value })}
              placeholder="Wake-word phrase (default: Hey PAME)"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
            />
          </div>
        </div>
      </div>
    );
  }

  if (section === "about") {
    return (
      <div className="p-5 sm:p-8 max-w-4xl mx-auto space-y-6 overflow-y-auto h-full">
        <div className="p-6 sm:p-8 rounded-2xl bg-[#0D0D15] border border-violet-500/25 space-y-4">
          <h1 className="text-3xl font-semibold text-white tracking-tight">PAME — Personal AI Assistant</h1>
          <p className="text-base text-violet-300 font-medium">
            Made with dedication by Jagesh Basumatary 🪷
          </p>
          <p className="text-sm text-zinc-300 leading-relaxed">
            PAME is a permanent personal AI assistant designed to be intelligent, expressive, multilingual (including first-class Bodo बड़ो / Boro support), voice-enabled, privacy-conscious, and seamlessly connected to smartphone tools.
          </p>
          <div className="pt-3 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-zinc-500">Permanent Assistant Name</p>
              <p className="text-white font-semibold mt-0.5">PAME</p>
            </div>
            <div>
              <p className="text-zinc-500">Developer</p>
              <p className="text-white font-semibold mt-0.5">Jagesh Basumatary</p>
            </div>
            <div>
              <p className="text-zinc-500">Architecture</p>
              <p className="text-white font-semibold mt-0.5">Modular Clean Architecture · 24 Modules</p>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0C0C14] border border-white/[0.08] space-y-3 text-xs text-zinc-400 leading-relaxed">
          <p className="text-sm font-semibold text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-violet-400" />
            <span>Runtime Honesty &amp; External Dependencies</span>
          </p>
          <p>
            · Cloud reasoning, Bodo/Assamese audio transcription, and neural TTS use Google Gemini APIs mediated strictly through the Express backend (<span className="font-mono text-zinc-300">/api/pame/*</span>).
          </p>
          <p>
            · Offline device commands (timers, alarms, reminders, memory search, battery/connectivity checks, local music) run on-device without internet.
          </p>
          <p>
            · Native Android features (CameraManager hardware torch, NotificationListenerService, ContactsContract, AlarmManager, ForegroundService wake-word) are provided as complete Kotlin Jetpack Compose source modules in the Kotlin Blueprint tab.
          </p>
        </div>
      </div>
    );
  }

  // Android Kotlin Clean Architecture Studio
  const activeFile = KOTLIN_MODULES.find((m) => m.id === selectedKotlinId) || KOTLIN_MODULES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopiedId(activeFile.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadFile = () => {
    const blob = new Blob([activeFile.code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile.fileName.split("/").pop() || "PameModule.kt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-5 sm:p-8 max-w-6xl mx-auto space-y-6 overflow-y-auto h-full">
      <div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">Android Kotlin &amp; Jetpack Compose Blueprint</h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Complete Clean Architecture Kotlin modules, Gradle configuration, AndroidManifest permissions, and Phase 1–14 build plan for native Android deployment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2">
          {KOTLIN_MODULES.map((mod) => {
            const active = mod.id === activeFile.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedKotlinId(mod.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                  active
                    ? "bg-violet-950/30 border-violet-500/60 text-white"
                    : "bg-[#0C0C14] border-white/[0.08] text-zinc-300 hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold truncate">{mod.fileName}</span>
                  <span className="text-[11px] text-zinc-500 shrink-0">{mod.category}</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">{mod.summary}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 flex flex-col rounded-2xl bg-[#0A0A10] border border-white/[0.08] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#0E0E17]">
            <div>
              <p className="font-mono text-xs font-semibold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-violet-400" />
                <span>{activeFile.packagePath}</span>
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">{activeFile.summary}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                {copiedId === activeFile.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === activeFile.id ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadFile}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <pre className="p-4 text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed max-h-[520px]">
            <code>{activeFile.code}</code>
          </pre>
        </div>
      </div>

      {/* Phase 1 - 14 Roadmap */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-violet-400" />
          <span>Incremental Android Build Roadmap (Phases 1–14)</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ANDROID_PHASES.map((p) => (
            <div key={p.phase} className="p-4 rounded-xl bg-[#0C0C14] border border-white/[0.08]">
              <p className="text-xs font-semibold text-violet-300">
                Phase {p.phase} · {p.title}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1">
                Modules: {p.modules.join(", ")}
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">
                {p.requirements.join(" · ")}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
