import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import type { FinaleDay } from "../types";
import { sfx } from "../lib/audio";
import Fireworks from "./Fireworks";
import Snowfall from "./Snowfall";
import { useMediaUrl } from "./content/useMediaUrl";

interface FinaleModalProps {
  content: FinaleDay;
  recipient: string;
  replay: boolean;
  master: CryptoKey;
  onClose: () => void;
}

const COUNT_START = 10;

const FLYING_GIFTS = [
  "🎁",
  "🎀",
  "❤️",
  "✨",
  "🎄",
  "⭐",
  "🎁",
  "🔔",
  "✨",
  "❤️",
  "🎁",
  "🌟",
  "🎁",
  "🎀",
].map((emoji, index) => ({
  emoji,
  left: (index * 37 + 5) % 94,
  size: 22 + (index % 5) * 11,
  delay: -((index * 0.63) % 4.2),
  duration: 3.2 + (index % 4) * 0.6,
  sway: (index % 2 === 0 ? 1 : -1) * (40 + (index % 3) * 35),
  spin: (index % 2 === 0 ? 1 : -1) * (220 + index * 22),
}));

function wowConfetti(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const heart = confetti.shapeFromText({ text: "❤", scalar: 2.2 });
  const gift = confetti.shapeFromText({ text: "🎁", scalar: 2.2 });
  const colors = ["#f7e3b4", "#e6c37c", "#c9963f", "#e0455a", "#fff6e3"];

  confetti({
    particleCount: 150,
    spread: 100,
    startVelocity: 50,
    origin: { x: 0.5, y: 0.5 },
    colors,
    zIndex: 2000,
    ticks: 200,
  });
  window.setTimeout(() => {
    confetti({
      particleCount: 80,
      angle: 60,
      spread: 70,
      origin: { x: 0, y: 0.72 },
      colors,
      zIndex: 2000,
      ticks: 180,
    });
  }, 160);
  window.setTimeout(() => {
    confetti({
      particleCount: 80,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.72 },
      colors,
      zIndex: 2000,
      ticks: 180,
    });
  }, 240);
  window.setTimeout(() => {
    confetti({
      particleCount: 30,
      spread: 110,
      startVelocity: 34,
      origin: { x: 0.5, y: 0.4 },
      shapes: [heart, gift],
      scalar: 2,
      colors: ["#e0455a", "#e6c37c", "#f08a97"],
      zIndex: 2000,
      ticks: 220,
    });
  }, 340);
}

export default function FinaleModal({
  content,
  recipient,
  replay,
  master,
  onClose,
}: FinaleModalProps) {
  const reduce = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const [stage, setStage] = useState<"countdown" | "wow" | "reveal">(
    replay ? "reveal" : "countdown",
  );
  const [count, setCount] = useState(COUNT_START);
  const photo = useMediaUrl(master, content.photo);
  const paragraphs = useMemo(
    () =>
      content.text
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean),
    [content.text],
  );

  // Cuenta regresiva
  useEffect(() => {
    if (stage !== "countdown") return;
    const interval = reduce ? 380 : 1000;
    const id = window.setInterval(
      () => setCount((value) => Math.max(0, value - 1)),
      interval,
    );
    return () => window.clearInterval(id);
  }, [stage, reduce]);

  useEffect(() => {
    if (stage !== "countdown" || count <= 0) return;
    sfx.playTick();
    if (count <= 8 && count % 2 === 0) sfx.playFirework();
  }, [stage, count]);

  useEffect(() => {
    if (stage === "countdown" && count <= 0) {
      sfx.playWow();
      setStage("wow");
    }
  }, [stage, count]);

  // Momento "wooow"
  useEffect(() => {
    if (stage !== "wow") return;
    wowConfetti();
    const timers = [
      window.setTimeout(() => sfx.playFirework(), 900),
      window.setTimeout(() => {
        wowConfetti();
        sfx.playFirework();
      }, 1700),
      window.setTimeout(() => sfx.playFirework(), 2600),
      window.setTimeout(() => {
        setStage("reveal");
        sfx.playReveal();
      }, reduce ? 1400 : 4400),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [stage, reduce]);

  // Esc + bloquear scroll
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && stage === "reveal") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [stage, onClose]);

  return (
    <motion.div
      className="finale-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Regalo del día 25"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      onMouseDown={(event) => {
        if (stage === "reveal" && event.target === event.currentTarget) onClose();
      }}
    >
      <div className="finale-sky" aria-hidden="true" />
      <Snowfall />
      <Fireworks
        mode={stage === "countdown" ? "countdown" : stage === "wow" ? "wow" : "calm"}
      />

      {(stage === "wow" || stage === "reveal") && (
        <div className="finale-party" aria-hidden="true">
          <span className="finale-santa finale-santa--one">🦌🦌🛷🎅</span>
          <span className="finale-santa finale-santa--two">🎅✨</span>
          {FLYING_GIFTS.map((gift, index) => (
            <span
              key={index}
              className="finale-gift"
              style={
                {
                  left: `${gift.left}%`,
                  fontSize: `${gift.size}px`,
                  animationDelay: `${gift.delay}s`,
                  animationDuration: `${gift.duration}s`,
                  "--sway": `${gift.sway}px`,
                  "--spin": `${gift.spin}deg`,
                } as CSSProperties
              }
            >
              {gift.emoji}
            </span>
          ))}
        </div>
      )}

      {stage === "countdown" && (
        <div className="finale-count">
          <p className="finale-kicker">Cuenta regresiva</p>
          <motion.div
            key={count}
            className="finale-number"
            initial={{ scale: 1.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            {count}
          </motion.div>
          <p className="finale-sub">Para el último regalo, mi amor…</p>
        </div>
      )}

      {stage === "wow" && (
        <motion.div
          className="finale-wow"
          initial={{ opacity: 0, scale: 0.75 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 150, damping: 13 }}
        >
          <p className="finale-wow-kicker">Día 25 · Llegó la Navidad</p>
          <h2 className="finale-wow-title">
            ¡Feliz Navidad,
            <br />
            {recipient}!
          </h2>
          <p className="finale-wow-sub">¡Wooow! 🎄✨</p>
        </motion.div>
      )}

      {stage === "reveal" && (
        <motion.div
          className="reveal-shell finale-shell"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.article
            className="reveal-card finale-card"
            initial={{ opacity: 0, y: 150, scale: 0.72, rotateX: 22 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            transition={{ type: "spring", stiffness: 150, damping: 17, mass: 0.9 }}
          >
            <button
              type="button"
              className="reveal-close"
              onClick={onClose}
              aria-label="Cerrar"
              autoFocus
            >
              <span aria-hidden="true">×</span>
            </button>

            <div className="reveal-ribbon" aria-hidden="true">
              ¡Feliz Navidad!
            </div>

            <header className="reveal-head">
              <span className="reveal-day">Día 25 · El último regalo</span>
              <h2 className="reveal-title">{content.title}</h2>
            </header>

            <div className="finale-photo">
              {photo.loading && (
                <div className="skeleton">
                  <span className="skeleton-shine" />
                </div>
              )}
              {photo.error && <p className="media-error">No se pudo cargar la foto.</p>}
              {photo.url && (
                <motion.img
                  src={photo.url}
                  alt={content.title}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6 }}
                />
              )}
            </div>

            <div className="letter-paper finale-letter">
              {paragraphs.map((paragraph, index) => (
                <motion.p
                  key={index}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + index * 0.16, duration: 0.5 }}
                >
                  {paragraph}
                </motion.p>
              ))}
              {content.signature && (
                <motion.p
                  className="letter-signature"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 + paragraphs.length * 0.16 }}
                >
                  {content.signature}
                </motion.p>
              )}
            </div>

            <div className="content-actions">
              {photo.url && (
                <a
                  className="btn btn--gold btn--sm"
                  href={photo.url}
                  download={content.photo.name}
                >
                  Descargar foto
                </a>
              )}
            </div>

            <footer className="reveal-foot">
              <span className="reveal-foot-heart" aria-hidden="true">
                ❤
              </span>
              <span>Gracias por acompañarme en estos 17 días, mi amor</span>
            </footer>
          </motion.article>
        </motion.div>
      )}
    </motion.div>
  );
}
