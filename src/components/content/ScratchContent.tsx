import {
  useCallback,
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import confetti from "canvas-confetti";
import type { CouponDay, ScratchDay } from "../../types";
import { sfx } from "../../lib/audio";
import { CouponContent } from "./cards";

interface ScratchContentProps {
  content: ScratchDay;
  solved: boolean;
  onSolved: () => void;
  redeemedAt?: number;
  onRedeem: () => void;
}

function celebrate(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  confetti({
    particleCount: 110,
    spread: 85,
    startVelocity: 40,
    origin: { x: 0.5, y: 0.55 },
    colors: ["#f7e3b4", "#e6c37c", "#c9963f", "#e0455a", "#fff6e3"],
    zIndex: 1300,
    ticks: 170,
  });
}

function drawFoil(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dpr: number,
): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#f9e7bd");
  gradient.addColorStop(0.3, "#e7c27a");
  gradient.addColorStop(0.5, "#cf9f4d");
  gradient.addColorStop(0.68, "#f2d79b");
  gradient.addColorStop(1, "#b9853a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Brillos diagonales
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = "#fff8e6";
  for (let i = -height; i < width + height; i += 54) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 20, 0);
    ctx.lineTo(i + 20 + height, height);
    ctx.lineTo(i + height, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Purpurina
  ctx.save();
  const sparkles = Math.max(90, Math.round((width * height) / 380));
  for (let i = 0; i < sparkles; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    ctx.globalAlpha = Math.random() * 0.22 + 0.06;
    ctx.fillStyle = Math.random() > 0.5 ? "#fff8e6" : "#7a4a18";
    ctx.beginPath();
    ctx.arc(x, y, Math.random() * 1.5 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Texto
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(125, 34, 48, 0.55)";
  ctx.font = `${Math.min(20, width / 20)}px system-ui, sans-serif`;
  ctx.fillText("♥   ♥   ♥", 0, -44);
  ctx.fillStyle = "rgba(74, 35, 24, 0.82)";
  ctx.font = `700 ${Math.min(24, Math.max(18, width / 16))}px "Playfair Display", Georgia, serif`;
  ctx.fillText("RASCA AQUÍ", 0, -8);
  ctx.fillStyle = "rgba(74, 35, 24, 0.62)";
  ctx.font = `600 ${Math.min(13, Math.max(11, width / 30))}px Inter, system-ui, sans-serif`;
  ctx.fillText("con el mouse, mi amor", 0, 18);
  ctx.restore();
}

function ScratchGame({
  content,
  prize,
  onSolved,
}: {
  content: ScratchDay;
  prize: CouponDay;
  onSolved: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const doneRef = useRef(false);
  const movesRef = useRef(0);

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w < 10 || h < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctxRef.current = ctx;
    sizeRef.current = { w, h, dpr };
    drawFoil(ctx, w, h, dpr);
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setup());
    const observer = new ResizeObserver(() => {
      const stage = stageRef.current;
      if (!stage || doneRef.current) return;
      const { w, h } = sizeRef.current;
      if (
        Math.abs(stage.clientWidth - w) > 2 ||
        Math.abs(stage.clientHeight - h) > 2
      ) {
        setup();
      }
    });
    if (stageRef.current) observer.observe(stageRef.current);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [setup]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    celebrate();
    sfx.playReveal();
    onSolved();
  }, [onSolved]);

  const checkProgress = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let clear = 0;
    let total = 0;
    const step = Math.max(8, Math.round(14 * sizeRef.current.dpr));
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        total += 1;
        if (data[(y * width + x) * 4 + 3] < 30) clear += 1;
      }
    }
    if (total > 0 && clear / total >= 0.55) finish();
  }, [finish]);

  const scratch = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      const ctx = ctxRef.current;
      if (!canvas || !ctx || doneRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = 48;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const last = lastRef.current;
      if (last) {
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();
      lastRef.current = { x, y };
      movesRef.current += 1;
      if (movesRef.current % 6 === 0) checkProgress();
    },
    [checkProgress],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (doneRef.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    lastRef.current = null;
    scratch(event.clientX, event.clientY);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    scratch(event.clientX, event.clientY);
  };

  const onPointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastRef.current = null;
    checkProgress();
  };

  return (
    <div className="scratch">
      <p className="scratch-intro">
        {content.intro ?? "Rasca la tarjeta con el mouse para descubrir tu premio."}
      </p>

      <div className="scratch-stage" ref={stageRef}>
        <CouponContent content={prize} onRedeem={() => undefined} hideActions />
        <canvas
          ref={canvasRef}
          className="scratch-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="img"
          aria-label="Tarjeta dorada para rascar. Arrastra el mouse para descubrir el premio."
        />
      </div>

      <button type="button" className="scratch-skip" onClick={finish}>
        Prefiero que lo raspes tú
      </button>
    </div>
  );
}

export default function ScratchContent({
  content,
  solved,
  onSolved,
  redeemedAt,
  onRedeem,
}: ScratchContentProps) {
  const prize: CouponDay = {
    kind: "coupon",
    title: content.prize.title,
    description: content.prize.description,
    emoji: content.prize.emoji,
    note: content.prize.note,
  };

  if (solved) {
    return (
      <div className="scratch scratch--won">
        <p className="scratch-win">¡Lo raspaste! ❤</p>
        <CouponContent
          content={prize}
          redeemedAt={redeemedAt}
          onRedeem={onRedeem}
        />
      </div>
    );
  }

  return <ScratchGame content={content} prize={prize} onSolved={onSolved} />;
}
