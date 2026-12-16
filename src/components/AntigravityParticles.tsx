import { useEffect, useRef } from "react";
import {
  getPalette,
  type AccentPaletteId,
  type ParticleDensity,
} from "../lib/appearance";
import type { ThemeMode } from "../types";

interface AntigravityParticlesProps {
  enabled: boolean;
  density: ParticleDensity;
  cursorReact: boolean;
  palette: AccentPaletteId;
  theme: ThemeMode;
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  driftX: number;
  driftY: number;
  alpha: number;
  phase: number;
  color: string;
}

const COUNT_MAP: Record<ParticleDensity, number> = {
  subtle: 46,
  medium: 84,
  intense: 128,
};

export function AntigravityParticles({
  enabled,
  density,
  cursorReact,
  palette,
  theme,
}: AntigravityParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const pal = getPalette(palette);
    const colors = pal.particleColors;
    const isLight = theme === "light";
    const baseOpacity = isLight ? 0.55 : theme === "blackout" ? 0.88 : 0.75;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 3);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = COUNT_MAP[density];
    const particles: StarParticle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0,
      vy: 0,
      size: 1.3 + Math.random() * 1.9,
      driftX: (Math.random() - 0.5) * 0.36,
      driftY: (Math.random() - 0.5) * 0.36,
      alpha: 0.3 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      color: colors[i % colors.length],
    }));

    const pointer = { x: -9999, y: -9999, active: false };

    const onPointerMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onPointerMove, { passive: true });
    window.addEventListener("mouseleave", onPointerLeave);

    let rafId = 0;
    let time = 0;
    const fieldRadius = 155;
    const linkDist = density === "intense" ? 130 : 115;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      time += 0.012;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.x += p.driftX + Math.sin(time + p.phase) * 0.14;
        p.y += p.driftY + Math.cos(time * 0.9 + p.phase) * 0.14;

        if (p.y < -16) p.y = height + 16;
        if (p.y > height + 16) p.y = -16;
        if (p.x < -16) p.x = width + 16;
        if (p.x > width + 16) p.x = -16;

        let boost = 0;
        if (cursorReact && pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < fieldRadius && dist > 0.001) {
            const force = (1 - dist / fieldRadius) ** 1.5;
            p.vx += (dx / dist) * force * 0.85;
            p.vy += (dy / dist) * force * 0.85;
            boost = force * 0.45;
          }
        }

        p.vx *= 0.91;
        p.vy *= 0.91;
        p.x += p.vx;
        p.y += p.vy;

        const twinkle = 0.72 + Math.sin(time * 1.8 + p.phase) * 0.28;
        ctx.globalAlpha = Math.min(0.95, (p.alpha * twinkle + boost) * baseOpacity);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + boost * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }

      // Constellation connecting threads between nearby stars + cursor links
      ctx.lineWidth = 0.85;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < linkDist) {
            ctx.globalAlpha = (1 - dist / linkDist) * (isLight ? 0.17 : 0.26);
            ctx.strokeStyle = a.color;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        if (cursorReact && pointer.active) {
          const cd = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (cd < fieldRadius) {
            ctx.globalAlpha = (1 - cd / fieldRadius) * (isLight ? 0.22 : 0.34);
            ctx.strokeStyle = a.color;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [enabled, density, cursorReact, palette, theme]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0"
    />
  );
}
