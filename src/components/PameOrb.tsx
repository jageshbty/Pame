import { useEffect, useRef } from "react";
import { AvatarTheme, OrbState } from "../types/pame";

interface PameOrbProps {
  state: OrbState;
  audioLevel: number; // 0..1
  theme: AvatarTheme;
  hologramGrid: boolean;
  personalityColor?: string;
  size?: number;
  onClick?: () => void;
}

export function PameOrb({
  state,
  audioLevel,
  theme,
  hologramGrid,
  size = 240,
  onClick,
}: PameOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const levelRef = useRef(audioLevel);
  const themeRef = useRef(theme);
  const holoRef = useRef(hologramGrid);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    levelRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    holoRef.current = hologramGrid;
  }, [hologramGrid]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let smoothedLevel = 0;
    const start = performance.now();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const render = (now: number) => {
      const t = reducedMotion ? 0 : (now - start) / 1000;
      const curState = stateRef.current;
      const targetLevel = levelRef.current;
      smoothedLevel += (targetLevel - smoothedLevel) * 0.18;

      const cx = size / 2;
      const cy = size / 2;
      const baseR = size * 0.25;

      ctx.clearRect(0, 0, size, size);

      // Optional future holographic spatial grid projection backdrop
      if (holoRef.current) {
        ctx.save();
        ctx.strokeStyle = "rgba(139, 92, 246, 0.14)";
        ctx.lineWidth = 0.75;
        for (let r = 1; r <= 3; r++) {
          ctx.beginPath();
          ctx.ellipse(cx, cy + baseR * 0.85, baseR * (0.7 + r * 0.35), baseR * (0.16 + r * 0.08), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (curState === "stopped") {
        // Static desaturated stopped state
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseR * 1.15);
        grad.addColorStop(0, "rgba(100, 100, 115, 0.45)");
        grad.addColorStop(0.6, "rgba(38, 38, 48, 0.35)");
        grad.addColorStop(1, "rgba(6, 6, 10, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(161, 161, 170, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 0.78, 0, Math.PI * 2);
        ctx.stroke();

        rafId = requestAnimationFrame(render);
        return;
      }

      // Compute dynamic scale and aura intensity per state
      let pulse = Math.sin(t * 1.8) * 0.04;
      let ringCount = 2;
      let primaryRgb = "139, 92, 246"; // violet-500
      let secondaryRgb = "167, 139, 250"; // violet-400

      if (curState === "listening") {
        pulse = smoothedLevel * 0.28 + Math.sin(t * 5) * 0.02;
        ringCount = 3;
        primaryRgb = "167, 139, 250";
        secondaryRgb = "196, 181, 253";
      } else if (curState === "thinking") {
        pulse = Math.sin(t * 4.2) * 0.08;
        ringCount = 4;
        primaryRgb = "124, 58, 237";
        secondaryRgb = "192, 132, 252";
      } else if (curState === "speaking") {
        const speakWave = Math.abs(Math.sin(t * 7.5)) * 0.14 + smoothedLevel * 0.22;
        pulse = speakWave;
        ringCount = 3;
        primaryRgb = "139, 92, 246";
        secondaryRgb = "216, 180, 254";
      }

      const activeR = baseR * (1 + pulse);

      // Ambient outer radial bloom
      const outerGrad = ctx.createRadialGradient(cx, cy, activeR * 0.2, cx, cy, activeR * 1.9);
      outerGrad.addColorStop(0, `rgba(${secondaryRgb}, 0.55)`);
      outerGrad.addColorStop(0.45, `rgba(${primaryRgb}, 0.22)`);
      outerGrad.addColorStop(1, "rgba(6, 6, 10, 0)");
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, activeR * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Theme-specific visual rendering
      if (themeRef.current === "lotus-aura") {
        // 8-petal subtle lotus aura geometry
        const petals = 8;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (curState === "thinking" ? 0.55 : 0.15));
        for (let i = 0; i < petals; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / petals);
          ctx.strokeStyle = `rgba(${secondaryRgb}, ${curState === "idle" ? 0.24 : 0.45})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.ellipse(0, -activeR * 0.52, activeR * 0.26, activeR * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (themeRef.current === "hologram-mesh") {
        // Wireframe orbital meridian rings
        ctx.save();
        ctx.strokeStyle = `rgba(${secondaryRgb}, 0.42)`;
        ctx.lineWidth = 1;
        for (let m = 0; m < 4; m++) {
          const angle = t * 0.4 + (m * Math.PI) / 4;
          ctx.beginPath();
          ctx.ellipse(cx, cy, activeR * 0.95, activeR * 0.34, angle, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Dynamic radial waveform (for listening & speaking)
      if (curState === "listening" || curState === "speaking") {
        const points = 64;
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= points; i++) {
          const theta = (i / points) * Math.PI * 2;
          const amp =
            curState === "listening"
              ? (0.06 + smoothedLevel * 0.28) * Math.sin(theta * 6 + t * 8)
              : (0.07 + smoothedLevel * 0.22) * Math.sin(theta * 8 - t * 10);
          const r = activeR * (1.12 + amp);
          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${secondaryRgb}, 0.85)`;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.restore();
      }

      // Concentric neon rings (especially animated during thinking)
      for (let r = 0; r < ringCount; r++) {
        const offset = ((t * (curState === "thinking" ? 1.4 : 0.6) + r / ringCount) % 1);
        const radius = activeR * (0.9 + offset * 0.72);
        const alpha = (1 - offset) * (curState === "thinking" ? 0.55 : 0.32);

        ctx.strokeStyle = `rgba(${secondaryRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = curState === "thinking" ? 1.8 : 1.2;

        if (curState === "thinking") {
          const arcStart = t * (r % 2 === 0 ? 2.2 : -1.8) + r;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, arcStart, arcStart + Math.PI * 1.15);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Inner luminous core sphere
      const coreGrad = ctx.createRadialGradient(
        cx - activeR * 0.2,
        cy - activeR * 0.2,
        activeR * 0.08,
        cx,
        cy,
        activeR * 0.78
      );
      coreGrad.addColorStop(0, "rgba(245, 243, 255, 0.95)");
      coreGrad.addColorStop(0.35, `rgba(${secondaryRgb}, 0.85)`);
      coreGrad.addColorStop(0.8, `rgba(${primaryRgb}, 0.65)`);
      coreGrad.addColorStop(1, `rgba(${primaryRgb}, 0.08)`);

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, activeR * 0.78, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [size]);

  const stateLabel: Record<OrbState, string> = {
    idle: "Ready",
    listening: "Listening",
    thinking: "Thinking",
    speaking: "Speaking",
    stopped: "Stopped",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`PAME Orb — ${stateLabel[state]}. Tap to interact.`}
      className="group relative flex flex-col items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="block transition-transform duration-200 group-active:scale-[0.97]"
      />
      <span className="mt-1 text-xs font-medium tracking-wide text-zinc-400">
        {stateLabel[state]}
      </span>
    </button>
  );
}
