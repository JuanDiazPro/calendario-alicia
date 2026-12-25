import { useEffect, useRef } from "react";

interface FireworksProps {
  mode?: "countdown" | "wow" | "calm";
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const COLORS = [
  "#f7e3b4",
  "#e6c37c",
  "#ff6b6b",
  "#e0455a",
  "#ffffff",
  "#ffd166",
  "#8be9fd",
  "#ff9ff3",
];

export default function Fireworks({ mode = "calm" }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let raf = 0;
    let last = performance.now();
    const particles: Particle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const burst = () => {
      const cx = width * (0.1 + Math.random() * 0.8);
      const cy = height * (0.08 + Math.random() * 0.48);
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const big = mode === "wow";
      const count = reduce
        ? 22
        : big
          ? 52 + Math.floor(Math.random() * 28)
          : 40 + Math.floor(Math.random() * 22);
      const speed = (big ? 280 : 210) + Math.random() * 90;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const velocity = speed * (0.35 + Math.random() * 0.65);
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: 0,
          maxLife: 0.85 + Math.random() * 0.85,
          color:
            Math.random() < 0.28
              ? COLORS[Math.floor(Math.random() * COLORS.length)]
              : color,
          size: 1.3 + Math.random() * 1.8,
        });
      }
      particles.push({
        x: cx,
        y: cy,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.2,
        color,
        size: 30,
      });
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.4, dt * 3)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 110 * dt;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const progress = p.life / p.maxLife;
        const alpha = Math.max(0, 1 - progress);

        if (p.size > 10) {
          const r = p.size * (0.5 + progress * 2.4);
          const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          gradient.addColorStop(0, p.color);
          gradient.addColorStop(1, "rgba(0,0,0,0)");
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    const interval =
      mode === "wow" ? 140 : mode === "countdown" ? 850 : 1400;
    const spawn = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      burst();
      if (mode === "wow" && Math.random() < 0.45) burst();
    }, interval);
    const first = window.setTimeout(burst, 120);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(spawn);
      window.clearTimeout(first);
      window.removeEventListener("resize", resize);
    };
  }, [mode]);

  return <canvas ref={canvasRef} className="fireworks-canvas" aria-hidden="true" />;
}
