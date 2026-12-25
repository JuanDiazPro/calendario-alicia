import { useEffect, type CSSProperties } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { sfx } from "../lib/audio";
import Fireworks from "./Fireworks";
import Snowfall from "./Snowfall";

const GIFTS = [
  "🎁",
  "🎀",
  "❤️",
  "✨",
  "🎄",
  "⭐",
  "🎈",
  "🔔",
  "✨",
  "❤️",
  "🎁",
  "🌟",
  "🎁",
  "🎀",
].map((emoji, index) => ({
  emoji,
  left: (index * 41 + 4) % 94,
  size: 20 + (index % 5) * 11,
  delay: -((index * 0.7) % 4),
  duration: 3.4 + (index % 4) * 0.5,
  sway: (index % 2 === 0 ? 1 : -1) * (40 + (index % 3) * 30),
  spin: (index % 2 === 0 ? 1 : -1) * (240 + index * 18),
}));

export default function SeeYouOverlay({
  recipient,
  onClose,
}: {
  recipient: string;
  onClose: () => void;
}) {
  useEffect(() => {
    sfx.playWow();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const colors = ["#f7e3b4", "#e6c37c", "#c9963f", "#e0455a", "#fff6e3"];
      confetti({
        particleCount: 130,
        spread: 100,
        startVelocity: 46,
        origin: { x: 0.5, y: 0.5 },
        colors,
        zIndex: 2000,
        ticks: 190,
      });
      const heart = confetti.shapeFromText({ text: "❤", scalar: 2.2 });
      window.setTimeout(() => {
        confetti({
          particleCount: 26,
          spread: 120,
          startVelocity: 32,
          origin: { x: 0.5, y: 0.42 },
          shapes: [heart],
          scalar: 2,
          colors: ["#e0455a", "#f08a97"],
          zIndex: 2000,
          ticks: 200,
        });
      }, 300);
    }

    let fired = 0;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible" || fired >= 8) return;
      fired += 1;
      sfx.playFirework();
    }, 1200);
    const stop = window.setTimeout(() => window.clearInterval(id), 11_000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      className="seeyou-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Nos vemos el próximo año"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="finale-sky" aria-hidden="true" />
      <Snowfall />
      <Fireworks mode="calm" />

      <div className="finale-party" aria-hidden="true">
        {GIFTS.map((gift, index) => (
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

      <motion.div
        className="seeyou-content"
        initial={{ opacity: 0, y: 46, scale: 0.88 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 15, delay: 0.15 }}
      >
        <p className="seeyou-kicker">Calendario de adviento · 2026</p>
        <div className="seeyou-year" aria-hidden="true">
          2027
        </div>
        <h2 className="seeyou-title">Nos vemos el próximo año</h2>
        <p className="seeyou-sub">
          Con más sorpresas, más cartas y el mismo amor de siempre.
        </p>
        <p className="seeyou-sign">Te amo, {recipient} ❤</p>
        <button type="button" className="btn btn--gold" onClick={onClose}>
          Hasta pronto, mi amor
        </button>
      </motion.div>
    </motion.div>
  );
}
