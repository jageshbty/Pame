export interface BatterySnapshot {
  supported: boolean;
  percentage: number | null;
  charging: boolean | null;
  dischargingTime: number | null;
}

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
  dischargingTime: number;
}

export async function readBrowserBattery(): Promise<BatterySnapshot> {
  const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManagerLike> };
  if (typeof nav.getBattery !== "function") {
    return { supported: false, percentage: null, charging: null, dischargingTime: null };
  }
  try {
    const bm = await nav.getBattery();
    return {
      supported: true,
      percentage: Math.round(bm.level * 100),
      charging: bm.charging,
      dischargingTime: Number.isFinite(bm.dischargingTime) ? bm.dischargingTime : null,
    };
  } catch {
    return { supported: false, percentage: null, charging: null, dischargingTime: null };
  }
}

export interface NetworkDiagnostics {
  browserOnline: boolean;
  apiReachable: boolean;
  geminiConfigured: boolean;
  connectionType: string;
  downlinkMbps: number | null;
  checkedAt: number;
}

export async function checkNetworkDiagnostics(): Promise<NetworkDiagnostics> {
  const browserOnline = navigator.onLine;
  const navConn = (navigator as Navigator & {
    connection?: { effectiveType?: string; downlink?: number; type?: string };
  }).connection;

  let apiReachable = false;
  let geminiConfigured = false;

  if (browserOnline) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch("/api/health", { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        apiReachable = Boolean(data.ok);
        geminiConfigured = Boolean(data.geminiConfigured);
      }
    } catch {
      apiReachable = false;
    }
  }

  return {
    browserOnline,
    apiReachable,
    geminiConfigured,
    connectionType: navConn?.type || navConn?.effectiveType || "unknown",
    downlinkMbps: typeof navConn?.downlink === "number" ? navConn.downlink : null,
    checkedAt: Date.now(),
  };
}

// Local Web Audio ambient music engine for genuine Play/Pause/Next/Prev feedback in browser
export interface LocalTrack {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  freqs: number[];
}

export const LOCAL_TRACKS: LocalTrack[] = [
  {
    id: "t1",
    title: "Lotus Horizon (Ambient)",
    artist: "PAME Local Synth",
    bpm: 78,
    freqs: [220, 277.18, 329.63, 440],
  },
  {
    id: "t2",
    title: "Violet Pulse Study",
    artist: "PAME Local Synth",
    bpm: 92,
    freqs: [196, 246.94, 293.66, 392],
  },
  {
    id: "t3",
    title: "Midnight Monsoon",
    artist: "PAME Local Synth",
    bpm: 68,
    freqs: [174.61, 220, 261.63, 349.23],
  },
];

class LocalAudioMusicPlayer {
  private ctx: AudioContext | null = null;
  private intervalId: number | null = null;
  private isPlaying = false;
  private trackIndex = 0;
  private step = 0;

  getState() {
    return {
      isPlaying: this.isPlaying,
      track: LOCAL_TRACKS[this.trackIndex],
      trackIndex: this.trackIndex,
    };
  }

  play() {
    if (this.isPlaying) return this.getState();
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      this.isPlaying = true;
      this.triggerNote();
      this.intervalId = window.setInterval(() => {
        this.triggerNote();
      }, 650);

      if ("mediaSession" in navigator) {
        const track = LOCAL_TRACKS[this.trackIndex];
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: "PAME Built-in Audio",
        });
        navigator.mediaSession.playbackState = "playing";
      }
    } catch {
      this.isPlaying = false;
    }
    return this.getState();
  }

  pause() {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "paused";
    }
    return this.getState();
  }

  next() {
    this.trackIndex = (this.trackIndex + 1) % LOCAL_TRACKS.length;
    this.step = 0;
    if (this.isPlaying) {
      this.pause();
      return this.play();
    }
    return this.getState();
  }

  previous() {
    this.trackIndex = (this.trackIndex - 1 + LOCAL_TRACKS.length) % LOCAL_TRACKS.length;
    this.step = 0;
    if (this.isPlaying) {
      this.pause();
      return this.play();
    }
    return this.getState();
  }

  private triggerNote() {
    if (!this.ctx || !this.isPlaying) return;
    const track = LOCAL_TRACKS[this.trackIndex];
    const freq = track.freqs[this.step % track.freqs.length];
    this.step++;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.04, this.ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.58);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.6);
  }
}

export const musicPlayer = new LocalAudioMusicPlayer();

export function playAlertChime() {
  try {
    const ctx = new AudioContext();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.36);
    });
  } catch {
    // AudioContext blocked if no user gesture yet
  }
}

// Compute a real 8-bin normalized acoustic signature from an AudioBuffer for local owner voice comparison
export async function extractAcousticFeatureVector(audioBlob: Blob): Promise<number[]> {
  const arrayBuf = await audioBlob.arrayBuffer();
  const audioCtx = new AudioContext();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuf);
    const channel = decoded.getChannelData(0);
    const bins = 8;
    const chunkSize = Math.max(1, Math.floor(channel.length / bins));
    const vector: number[] = [];

    for (let b = 0; b < bins; b++) {
      let sumSq = 0;
      let zcr = 0;
      const start = b * chunkSize;
      const end = Math.min(channel.length, start + chunkSize);
      for (let i = start; i < end; i++) {
        const s = channel[i];
        sumSq += s * s;
        if (i > start && (channel[i - 1] >= 0) !== (s >= 0)) {
          zcr++;
        }
      }
      const rms = Math.sqrt(sumSq / Math.max(1, end - start));
      const zcrNorm = zcr / Math.max(1, end - start);
      vector.push(Number((rms * 4 + zcrNorm * 2).toFixed(4)));
    }

    const norm = Math.sqrt(vector.reduce((acc, v) => acc + v * v, 0)) || 1;
    return vector.map((v) => Number((v / norm).toFixed(4)));
  } finally {
    await audioCtx.close();
  }
}

export function compareVoiceVectors(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return Math.max(0, Math.min(1, dot));
}
