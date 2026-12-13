import { useState } from "react";
import { Check, Info, Plus, Sparkles, Trash2 } from "lucide-react";
import { PameOrb } from "./PameOrb";
import {
  AvatarTheme,
  LanguageCode,
  PersonalityPreset,
  SUPPORTED_LANGUAGES,
} from "../types/pame";

interface PersonalityAndLanguageViewProps {
  section: "personality" | "language" | "avatar";
  personalities: PersonalityPreset[];
  activePersonalityId: string;
  onSelectPersonality: (id: string) => void;
  onUpdateIntensity: (intensity: number) => void;
  onCreateCustomPersonality: (preset: Omit<PersonalityPreset, "id" | "isCustom">) => void;
  onDeleteCustomPersonality: (id: string) => void;
  activeLanguage: LanguageCode;
  onSelectLanguage: (code: LanguageCode) => void;
  rememberLanguageConsent: boolean;
  onToggleLanguageConsent: () => void;
  avatarTheme: AvatarTheme;
  onSelectAvatarTheme: (theme: AvatarTheme) => void;
  hologramGrid: boolean;
  onToggleHologramGrid: () => void;
}

export function PersonalityAndLanguageView({
  section,
  personalities,
  activePersonalityId,
  onSelectPersonality,
  onUpdateIntensity,
  onCreateCustomPersonality,
  onDeleteCustomPersonality,
  activeLanguage,
  onSelectLanguage,
  rememberLanguageConsent,
  onToggleLanguageConsent,
  avatarTheme,
  onSelectAvatarTheme,
  hologramGrid,
  onToggleHologramGrid,
}: PersonalityAndLanguageViewProps) {
  const [newName, setNewName] = useState("");
  const [newTagline, setNewTagline] = useState("");
  const [newTone, setNewTone] = useState("");
  const [showCustomForm, setShowCustomForm] = useState(false);

  const activePreset = personalities.find((p) => p.id === activePersonalityId) || personalities[0];

  if (section === "personality") {
    return (
      <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-8 overflow-y-auto h-full">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Personality Customization</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Tune how PAME expresses itself in text and voice while preserving core intelligence, honesty, and identity.
          </p>
        </div>

        {/* Intensity Slider */}
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white">
                Active Mode: {activePreset.name}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">{activePreset.tagline}</p>
            </div>
            <span className="font-mono text-lg font-semibold text-violet-400 tabular-nums">
              {activePreset.intensity}/100
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={activePreset.intensity}
            onChange={(e) => onUpdateIntensity(Number(e.target.value))}
            aria-label="Personality intensity"
            className="w-full accent-violet-500 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-zinc-500">
            <span>Subtle (0)</span>
            <span>Balanced (50)</span>
            <span>Full Expressive (100)</span>
          </div>
        </div>

        {/* Personality Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {personalities.map((preset) => {
            const isSelected = preset.id === activePersonalityId;
            return (
              <div
                key={preset.id}
                className={`p-5 rounded-2xl border transition-colors ${
                  isSelected
                    ? "bg-violet-950/25 border-violet-500/60"
                    : "bg-[#0C0C14] border-white/[0.08] hover:border-white/20"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectPersonality(preset.id)}
                    className="text-left flex-1 focus:outline-none"
                  >
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{preset.name}</h3>
                      {preset.isCustom && (
                        <span className="text-xs text-violet-300">· Custom</span>
                      )}
                    </div>
                    <p className="text-xs text-violet-300/90 mt-0.5">{preset.tagline}</p>
                    <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{preset.description}</p>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {preset.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPersonality(preset.id)}
                        aria-label={`Delete ${preset.name}`}
                        className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-white/[0.05]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectPersonality(preset.id)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-violet-600 text-white"
                          : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      <span>{isSelected ? "Active" : "Select"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Personality Builder */}
        <div className="pt-2">
          {!showCustomForm ? (
            <button
              type="button"
              onClick={() => setShowCustomForm(true)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-violet-500/40 text-xs font-semibold text-violet-300 hover:bg-violet-500/10 inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Custom Personality Preset</span>
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newName.trim() || !newTone.trim()) return;
                onCreateCustomPersonality({
                  name: newName.trim(),
                  tagline: newTagline.trim() || "Custom conversational preset",
                  description: newTone.trim(),
                  customTone: newTone.trim(),
                  intensity: 70,
                  ttsStyle: newTone.trim(),
                });
                setNewName("");
                setNewTagline("");
                setNewTone("");
                setShowCustomForm(false);
              }}
              className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.1] space-y-4"
            >
              <h3 className="text-sm font-semibold text-white">New Custom Preset</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Preset name (e.g. Study Mentor)"
                  required
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#131320] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500"
                />
                <input
                  type="text"
                  value={newTagline}
                  onChange={(e) => setNewTagline(e.target.value)}
                  placeholder="Short tagline"
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#131320] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500"
                />
              </div>
              <textarea
                rows={3}
                value={newTone}
                onChange={(e) => setNewTone(e.target.value)}
                placeholder="Describe tone, humor level, and communication style..."
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#131320] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500"
              />
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
                >
                  Save Preset
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (section === "language") {
    return (
      <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-6 overflow-y-auto h-full">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">Multilingual &amp; Bodo System</h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Switch languages anytime via settings or voice commands (e.g., &ldquo;Speak in Bodo&rdquo;).
            </p>
          </div>
          <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={rememberLanguageConsent}
              onChange={onToggleLanguageConsent}
              className="w-4 h-4 accent-violet-500 rounded"
            />
            <span>Remember preferred language locally</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = lang.code === activeLanguage;
            return (
              <div
                key={lang.code}
                className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between gap-4 ${
                  isSelected
                    ? "bg-violet-950/25 border-violet-500/60"
                    : "bg-[#0C0C14] border-white/[0.08] hover:border-white/20"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {lang.name} <span className="text-zinc-400 font-normal">· {lang.nativeName}</span>
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectLanguage(lang.code)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${
                        isSelected
                          ? "bg-violet-600 text-white"
                          : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      <span>{isSelected ? "Active" : "Switch"}</span>
                    </button>
                  </div>

                  <p className="mt-2.5 text-xs text-zinc-300 italic">&ldquo;{lang.sampleGreeting}&rdquo;</p>

                  <div className="mt-3 space-y-1 text-[11px] text-zinc-400">
                    <p>Speech Recognition: {lang.sttSupport}</p>
                    <p>Voice Output: {lang.ttsSupport}</p>
                  </div>

                  {lang.limitationNote && (
                    <div className="mt-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-start gap-2 text-[11px] text-zinc-300 leading-relaxed">
                      <Info className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />
                      <span>{lang.limitationNote}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Avatar Customization & Holographic Architecture Screen
  const themes: Array<{ id: AvatarTheme; title: string; desc: string }> = [
    { id: "lotus-aura", title: "Lotus Aura", desc: "Eight-fold lotus geometry honoring PAME's signature emblem." },
    { id: "violet-core", title: "Violet Core", desc: "Minimal luminous energy sphere with smooth acoustic rings." },
    { id: "minimal-ring", title: "Minimal Ring", desc: "Clean circular resonance halo for distraction-free focus." },
    { id: "hologram-mesh", title: "Hologram Mesh", desc: "Spatial orbital meridian mesh ready for 3D / AR rendering." },
  ];

  return (
    <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-6 overflow-y-auto h-full">
      <div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">Avatar &amp; Visual Identity</h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Customize PAME&apos;s central orb renderer. Avatar rendering is decoupled from AI reasoning for future 3D/AR integration.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 p-6 rounded-2xl bg-[#0B0B12] border border-white/[0.08] flex flex-col items-center">
          <PameOrb
            state="speaking"
            audioLevel={0.45}
            theme={avatarTheme}
            hologramGrid={hologramGrid}
            size={230}
          />
          <p className="mt-3 text-xs text-zinc-400 text-center">
            Live reactive preview ({themes.find((t) => t.id === avatarTheme)?.title})
          </p>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {themes.map((t) => {
            const selected = t.id === avatarTheme;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectAvatarTheme(t.id)}
                className={`w-full text-left p-4 rounded-2xl border flex items-center justify-between gap-4 transition-colors ${
                  selected
                    ? "bg-violet-950/25 border-violet-500/60"
                    : "bg-[#0C0C14] border-white/[0.08] hover:border-white/20"
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-white">{t.title}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{t.desc}</p>
                </div>
                {selected && <Check className="w-5 h-5 text-violet-400 shrink-0" />}
              </button>
            );
          })}

          <div className="p-4 rounded-2xl bg-[#0D0D15] border border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white">Spatial Hologram Projection Plane</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Renders an orthographic spatial floor grid beneath the orb. Standard phone screens display 2D graphics; 3D/AR requires compatible spatial hardware.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleHologramGrid}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold shrink-0 ${
                hologramGrid ? "bg-violet-600 text-white" : "bg-white/[0.08] text-zinc-300"
              }`}
            >
              {hologramGrid ? "Enabled" : "Off"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
