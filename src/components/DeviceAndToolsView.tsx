import { useState } from "react";
import {
  AlarmClock,
  Battery,
  Bell,
  BellOff,
  Calculator,
  ExternalLink,
  Flashlight,
  Home,
  Lock,
  Mail,
  MessageSquare,
  Music,
  Pause,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Timer,
  Trash2,
  Volume2,
  Wifi,
  WifiOff,
  Youtube,
} from "lucide-react";
import { BatterySnapshot, NetworkDiagnostics } from "../services/deviceEngine";
import {
  AlarmItem,
  NotificationItem,
  ReminderItem,
  SmartHomeDevice,
  TimerItem,
} from "../types/pame";

interface DeviceAndToolsViewProps {
  section: "device" | "notifications";
  flashlightOn: boolean;
  flashlightNote: string | null;
  onToggleFlashlight: (on: boolean) => void;
  battery: BatterySnapshot;
  network: NetworkDiagnostics;
  onRefreshDiagnostics: () => void;
  offlineForced: boolean;
  onToggleOfflineForced: () => void;
  musicState: { isPlaying: boolean; track: { title: string; artist: string } };
  onMusicAction: (cmd: "play" | "pause" | "next" | "previous") => void;
  onSearchYouTube: (query: string) => void;
  onOpenApp: (app: string) => void;
  reminders: ReminderItem[];
  onAddReminder: (title: string, timeLabel: string, minutesFromNow: number) => void;
  onDeleteReminder: (id: string) => void;
  timers: TimerItem[];
  onAddTimer: (label: string, seconds: number) => void;
  onToggleTimer: (id: string) => void;
  onDeleteTimer: (id: string) => void;
  alarms: AlarmItem[];
  onAddAlarm: (time24: string, label: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onPrepareContact: (
    channel: "call" | "whatsapp" | "email",
    recipient: string,
    message?: string,
    subject?: string
  ) => void;
  smartDevices: SmartHomeDevice[];
  onToggleSmartDevice: (id: string) => void;
  // Notification reader props
  notificationReaderEnabled: boolean;
  onToggleNotificationReader: () => void;
  notificationPrivacyMode: boolean;
  onToggleNotificationPrivacyMode: () => void;
  permittedApps: string[];
  onTogglePermittedApp: (app: string) => void;
  notifications: NotificationItem[];
  onAddSampleNotification: () => void;
  onReadNotificationAloud: (item: NotificationItem) => void;
  onClearNotifications: () => void;
}

const ALL_NOTIFICATION_APPS = ["WhatsApp", "Messages", "Gmail", "Calendar", "Instagram", "YouTube"];

export function DeviceAndToolsView({
  section,
  flashlightOn,
  flashlightNote,
  onToggleFlashlight,
  battery,
  network,
  onRefreshDiagnostics,
  offlineForced,
  onToggleOfflineForced,
  musicState,
  onMusicAction,
  onSearchYouTube,
  onOpenApp,
  reminders,
  onAddReminder,
  onDeleteReminder,
  timers,
  onAddTimer,
  onToggleTimer,
  onDeleteTimer,
  alarms,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onPrepareContact,
  smartDevices,
  onToggleSmartDevice,
  notificationReaderEnabled,
  onToggleNotificationReader,
  notificationPrivacyMode,
  onToggleNotificationPrivacyMode,
  permittedApps,
  onTogglePermittedApp,
  notifications,
  onAddSampleNotification,
  onReadNotificationAloud,
  onClearNotifications,
}: DeviceAndToolsViewProps) {
  const [ytQuery, setYtQuery] = useState("");
  const [remTitle, setRemTitle] = useState("");
  const [remMins, setRemMins] = useState("15");
  const [timerLabel, setTimerLabel] = useState("Focus Sprint");
  const [timerMins, setTimerMins] = useState("5");
  const [alarmTime, setAlarmTime] = useState("07:00");
  const [alarmLabel, setAlarmLabel] = useState("Morning Routine");
  const [contactTarget, setContactTarget] = useState("");
  const [contactMsg, setContactMsg] = useState("");

  if (section === "notifications") {
    return (
      <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-6 overflow-y-auto h-full">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Notification Reader</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Explicit user-controlled notification reading. On Android, requires NotificationListenerService access. Sensitive content is masked when Privacy Mode is on.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {notificationReaderEnabled ? (
                <Bell className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
              ) : (
                <BellOff className="w-5 h-5 text-zinc-500 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-semibold text-white">Enable Notification Reading</p>
                <p className="text-xs text-zinc-400 mt-0.5">Allow PAME to summarize and read permitted notifications aloud.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleNotificationReader}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold shrink-0 ${
                notificationReaderEnabled ? "bg-violet-600 text-white" : "bg-white/[0.08] text-zinc-300"
              }`}
            >
              {notificationReaderEnabled ? "Enabled" : "Disabled"}
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Privacy Content Masking</p>
                <p className="text-xs text-zinc-400 mt-0.5">Hide message bodies &amp; OTPs until you explicitly view or unlock.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleNotificationPrivacyMode}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold shrink-0 ${
                notificationPrivacyMode ? "bg-violet-600 text-white" : "bg-white/[0.08] text-zinc-300"
              }`}
            >
              {notificationPrivacyMode ? "Masked" : "Visible"}
            </button>
          </div>
        </div>

        {/* Permitted Apps */}
        <div className="p-5 rounded-2xl bg-[#0C0C14] border border-white/[0.08] space-y-3">
          <h2 className="text-sm font-semibold text-white">Permitted Applications</h2>
          <div className="flex flex-wrap gap-2">
            {ALL_NOTIFICATION_APPS.map((app) => {
              const allowed = permittedApps.includes(app);
              return (
                <button
                  key={app}
                  type="button"
                  onClick={() => onTogglePermittedApp(app)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors border ${
                    allowed
                      ? "bg-violet-600/20 border-violet-500/50 text-violet-200"
                      : "bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {app} · {allowed ? "Allowed" : "Blocked"}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notification Queue Preview */}
        <div className="p-5 rounded-2xl bg-[#0C0C14] border border-white/[0.08] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Notification Queue</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Browser sandboxes cannot read OS notifications directly; test how PAME filters and reads permitted alerts here.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onAddSampleNotification}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
              >
                Simulate Incoming Alert
              </button>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onClearNotifications}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs text-zinc-300"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">No notifications in queue.</p>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((item) => {
                const isPermitted = permittedApps.includes(item.app);
                const hiddenByPrivacy = notificationPrivacyMode && item.sensitive;
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-[#11111B] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <span className="font-semibold text-white">{item.app}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.sender}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {new Date(item.receivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-200 mt-1">
                        {!isPermitted
                          ? "Blocked by app filter."
                          : hiddenByPrivacy
                          ? "Sensitive notification content hidden by Privacy Mode."
                          : item.content}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!notificationReaderEnabled || !isPermitted}
                      onClick={() => onReadNotificationAloud(item)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-violet-600/30 disabled:opacity-40 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-violet-400" />
                      <span>Read Aloud</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 max-w-6xl mx-auto space-y-8 overflow-y-auto h-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Device Controls &amp; Assistant Tools</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Hardware sensors, offline diagnostics, media sessions, timers, reminders, communication launchpads, and smart home routines.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshDiagnostics}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-zinc-200 inline-flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Sensors</span>
        </button>
      </div>

      {/* Top Row: Flashlight, Battery, Internet / Offline */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Flashlight className="w-4 h-4 text-violet-400" />
                <span>Flashlight</span>
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                {flashlightNote || "Uses camera torch constraint when device hardware allows, or screen torch fallback."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleFlashlight(!flashlightOn)}
            className={`w-full min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
              flashlightOn ? "bg-violet-600 text-white" : "bg-white/[0.07] hover:bg-white/[0.12] text-zinc-200"
            }`}
          >
            {flashlightOn ? "Turn Flashlight OFF" : "Turn Flashlight ON"}
          </button>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Battery className="w-4 h-4 text-violet-400" />
              <span>Battery Status</span>
            </h2>
            {battery.supported && battery.percentage !== null ? (
              <div className="mt-2">
                <p className="text-2xl font-semibold text-white tabular-nums">{battery.percentage}%</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {battery.charging ? "Charging connected" : "Discharging on battery"}
                </p>
              </div>
            ) : (
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                This browser restricts the Web Battery Status API. Native Android PAME reads BatteryManager directly.
              </p>
            )}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              {network.apiReachable && !offlineForced ? (
                <Wifi className="w-4 h-4 text-violet-400" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-400" />
              )}
              <span>Connectivity &amp; Offline Mode</span>
            </h2>
            <div className="mt-2 space-y-1 text-xs text-zinc-400">
              <p>Network Link: {network.browserOnline ? `Connected (${network.connectionType})` : "Disconnected"}</p>
              <p>PAME Gemini Backend: {network.apiReachable && !offlineForced ? "Reachable" : "Unavailable"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleOfflineForced}
            className={`w-full min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
              offlineForced ? "bg-amber-600/25 border border-amber-500/40 text-amber-200" : "bg-white/[0.07] text-zinc-200 hover:bg-white/[0.12]"
            }`}
          >
            {offlineForced ? "Offline Simulation Active (Tap to Go Online)" : "Test Offline Mode"}
          </button>
        </div>
      </div>

      {/* Music & YouTube + App Launchers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Music className="w-4 h-4 text-violet-400" />
              <span>Music &amp; Media Session</span>
            </h2>
            <span className="text-xs text-zinc-400">{musicState.isPlaying ? "Playing" : "Paused"}</span>
          </div>
          <div>
            <p className="text-base font-medium text-white">{musicState.track.title}</p>
            <p className="text-xs text-zinc-400">{musicState.track.artist}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onMusicAction("previous")}
              aria-label="Previous track"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white inline-flex items-center justify-center"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onMusicAction(musicState.isPlaying ? "pause" : "play")}
              className="flex-1 min-h-[44px] rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              {musicState.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{musicState.isPlaying ? "Pause" : "Play Ambient Audio"}</span>
            </button>
            <button
              type="button"
              onClick={() => onMusicAction("next")}
              aria-label="Next track"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white inline-flex items-center justify-center"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Youtube className="w-4 h-4 text-violet-400" />
            <span>YouTube &amp; App Shortcuts</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchYouTube(ytQuery.trim());
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={ytQuery}
              onChange={(e) => setYtQuery(e.target.value)}
              placeholder="Search YouTube videos..."
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#131320] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "youtube", label: "Open YouTube", icon: Youtube },
              { id: "calculator", label: "Calculator", icon: Calculator },
              { id: "whatsapp", label: "WhatsApp Web", icon: MessageSquare },
              { id: "instagram", label: "Instagram", icon: ExternalLink },
            ].map((app) => {
              const Icon = app.icon;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onOpenApp(app.id)}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.06] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5"
                >
                  <Icon className="w-3.5 h-3.5 text-violet-400" />
                  <span>{app.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Timers, Alarms & Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Timers */}
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Timer className="w-4 h-4 text-violet-400" />
            <span>Timers</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const mins = Math.max(1, Number(timerMins) || 1);
              onAddTimer(timerLabel.trim() || "Timer", mins * 60);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={timerLabel}
              onChange={(e) => setTimerLabel(e.target.value)}
              placeholder="Label"
              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
            />
            <input
              type="number"
              min={1}
              max={180}
              value={timerMins}
              onChange={(e) => setTimerMins(e.target.value)}
              className="w-16 min-h-[40px] px-2 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white tabular-nums"
            />
            <button
              type="submit"
              aria-label="Start timer"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-violet-600 hover:bg-violet-500 text-white inline-flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
          <div className="space-y-2">
            {timers.length === 0 && <p className="text-xs text-zinc-500">No active timers.</p>}
            {timers.map((t) => {
              const mm = String(Math.floor(t.remainingSeconds / 60)).padStart(2, "0");
              const ss = String(t.remainingSeconds % 60).padStart(2, "0");
              return (
                <div key={t.id} className="p-3 rounded-xl bg-[#12121D] border border-white/[0.06] flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-white">{t.label}</p>
                    <p className="font-mono text-sm text-violet-300 tabular-nums">
                      {mm}:{ss}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleTimer(t.id)}
                      className="p-2 rounded-lg bg-white/[0.06] text-xs text-zinc-200"
                    >
                      {t.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTimer(t.id)}
                      aria-label="Delete timer"
                      className="p-2 rounded-lg text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Alarms */}
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <AlarmClock className="w-4 h-4 text-violet-400" />
            <span>Alarms</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!alarmTime) return;
              onAddAlarm(alarmTime, alarmLabel.trim() || "Alarm");
            }}
            className="flex gap-2"
          >
            <input
              type="time"
              value={alarmTime}
              onChange={(e) => setAlarmTime(e.target.value)}
              className="min-h-[40px] px-2.5 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white tabular-nums"
            />
            <input
              type="text"
              value={alarmLabel}
              onChange={(e) => setAlarmLabel(e.target.value)}
              placeholder="Label"
              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
            />
            <button
              type="submit"
              aria-label="Add alarm"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-violet-600 hover:bg-violet-500 text-white inline-flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
          <div className="space-y-2">
            {alarms.length === 0 && <p className="text-xs text-zinc-500">No alarms set.</p>}
            {alarms.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-[#12121D] border border-white/[0.06] flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-semibold text-white tabular-nums">{a.time24}</p>
                  <p className="text-xs text-zinc-400">{a.label}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleAlarm(a.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      a.enabled ? "bg-violet-600 text-white" : "bg-white/[0.06] text-zinc-400"
                    }`}
                  >
                    {a.enabled ? "On" : "Off"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAlarm(a.id)}
                    aria-label="Delete alarm"
                    className="p-1.5 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reminders */}
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-violet-400" />
            <span>Reminders</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!remTitle.trim()) return;
              const mins = Math.max(1, Number(remMins) || 15);
              onAddReminder(remTitle.trim(), `In ${mins} min`, mins);
              setRemTitle("");
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Remind me to..."
              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white"
            />
            <input
              type="number"
              min={1}
              max={1440}
              value={remMins}
              onChange={(e) => setRemMins(e.target.value)}
              className="w-16 min-h-[40px] px-2 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white tabular-nums"
            />
            <button
              type="submit"
              aria-label="Add reminder"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-violet-600 hover:bg-violet-500 text-white inline-flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
          <div className="space-y-2">
            {reminders.length === 0 && <p className="text-xs text-zinc-500">No reminders scheduled.</p>}
            {reminders.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-[#12121D] border border-white/[0.06] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-xs font-medium truncate ${r.completed ? "line-through text-zinc-500" : "text-white"}`}>
                    {r.title}
                  </p>
                  <p className="text-[11px] text-zinc-400">{r.timeLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteReminder(r.id)}
                  aria-label="Delete reminder"
                  className="p-1.5 text-zinc-500 hover:text-red-400 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contacts / Calls / WhatsApp / Email + Smart Home */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Calls, WhatsApp &amp; Email (Confirmation-Gated)</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              PAME prepares communication actions and always asks explicit confirmation before launching.
            </p>
          </div>
          <div className="space-y-2.5">
            <input
              type="text"
              value={contactTarget}
              onChange={(e) => setContactTarget(e.target.value)}
              placeholder="Phone number or email address"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500"
            />
            <input
              type="text"
              value={contactMsg}
              onChange={(e) => setContactMsg(e.target.value)}
              placeholder="Optional message / body"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!contactTarget.trim()}
                onClick={() => onPrepareContact("call", contactTarget.trim())}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-violet-600/30 disabled:opacity-40 text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-violet-400" />
                <span>Prepare Call</span>
              </button>
              <button
                type="button"
                disabled={!contactTarget.trim()}
                onClick={() => onPrepareContact("whatsapp", contactTarget.trim(), contactMsg)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-violet-600/30 disabled:opacity-40 text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-violet-400" />
                <span>Prepare WhatsApp</span>
              </button>
              <button
                type="button"
                disabled={!contactTarget.trim()}
                onClick={() => onPrepareContact("email", contactTarget.trim(), contactMsg, "Message via PAME")}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-violet-600/30 disabled:opacity-40 text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-violet-400" />
                <span>Prepare Email</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Home className="w-4 h-4 text-violet-400" />
              <span>Smart Home &amp; Routines</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Modular smart home control preview. Security-sensitive devices require explicit confirmation.
            </p>
          </div>
          <div className="space-y-2.5">
            {smartDevices.map((dev) => (
              <div
                key={dev.id}
                className="p-3 rounded-xl bg-[#12121D] border border-white/[0.06] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold text-white">
                    {dev.name} <span className="text-zinc-500 font-normal">· {dev.room}</span>
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {dev.type === "lock" ? (dev.isOn ? "Locked" : "Unlocked") : dev.isOn ? "Active" : "Standby"}
                    {dev.requiresConfirmation ? " · Confirmation required" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSmartDevice(dev.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                    dev.isOn ? "bg-violet-600 text-white" : "bg-white/[0.07] text-zinc-300"
                  }`}
                >
                  {dev.type === "lock" ? (dev.isOn ? "Unlock" : "Lock") : dev.isOn ? "Turn Off" : "Turn On"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
