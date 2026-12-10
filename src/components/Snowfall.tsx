import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
  phase: number;
  alpha: number;
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = performance.now();

    const makeFlake = (initial = false): Flake => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -12,
      r: 0.9 + Math.random() * 2.4,
      vy: 10 + Math.random() * 38,
      drift: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.6,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(130, Math.max(40, width / 15)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    };

    const drawFrame = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        if (!reduce) {
          flake.y += flake.vy * dt;
          flake.phase += dt * 0.9;
          if (flake.y > height + 8) {
            flake.y = -8;
            flake.x = Math.random() * width;
          }
        }
        const x = flake.x + Math.sin(flake.phase) * flake.drift;
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${flake.alpha * 0.35})`;
        ctx.arc(x, flake.y, flake.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${flake.alpha})`;
        ctx.arc(x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      drawFrame(dt);
      if (!reduce) raf = requestAnimationFrame(loop);
    };

    resize();
    if (reduce) {
      drawFrame(0);
    } else {
      raf = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
}
