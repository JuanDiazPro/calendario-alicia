import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import type { DayContent } from "../types";
import { music, sfx } from "../lib/audio";
import {
  AudioContent,
  CouponContent,
  LetterContent,
  PhotoContent,
  SpotifyContent,
  VideoContent,
} from "./content/cards";
import QuizContent from "./content/QuizContent";
import ScratchContent from "./content/ScratchContent";

const CHARGE_MS = 1750;
const BURST_MS = 640;

const COLORS = ["#f7e3b4", "#e6c37c", "#c9963f", "#e0455a", "#fff6e3"];

function fireConfetti(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const heart = confetti.shapeFromText({ text: "❤", scalar: 2.1 });
  const star = confetti.shapeFromText({ text: "✦", scalar: 1.6 });

  confetti({
    particleCount: 130,
    spread: 105,
    startVelocity: 46,
    origin: { x: 0.5, y: 0.56 },
    colors: COLORS,
    zIndex: 1200,
    scalar: 1.05,
    ticks: 170,
  });
  window.setTimeout(() => {
    confetti({
      particleCount: 60,
      angle: 58,
      spread: 65,
      startVelocity: 52,
      origin: { x: 0.02, y: 0.72 },
      colors: COLORS,
      zIndex: 1200,
      ticks: 150,
    });
  }, 100);
  window.setTimeout(() => {
    confetti({
      particleCount: 60,
      angle: 122,
      spread: 65,
      startVelocity: 52,
      origin: { x: 0.98, y: 0.72 },
      colors: COLORS,
      zIndex: 1200,
      ticks: 150,
    });
  }, 160);
  window.setTimeout(() => {
    confetti({
      particleCount: 28,
      spread: 120,
      startVelocity: 34,
      origin: { x: 0.5, y: 0.45 },
      shapes: [heart, star],
      scalar: 2,
      colors: ["#e0455a", "#f08a97", "#e6c37c"],
      zIndex: 1200,
      ticks: 200,
    });
  }, 250);
}

interface RevealModalProps {
  day: number;
  content: DayContent;
  replay: boolean;
  master: CryptoKey;
  redeemedAt?: number;
  solved: boolean;
  onSolved: (day: number) => void;
  onRedeem: (day: number) => void;
  onClose: () => void;
}

type Stage = "charge" | "burst" | "reveal";

export default function RevealModal({
  day,
  content,
  replay,
  master,
  redeemedAt,
  solved,
  onSolved,
  onRedeem,
  onClose,
}: RevealModalProps) {
  const [stage, setStage] = useState<Stage>(replay ? "reveal" : "charge");

  useEffect(() => {
    if (stage === "charge") {
      sfx.startCharge(CHARGE_MS);
      const timer = window.setTimeout(() => setStage("burst"), CHARGE_MS);
      return () => window.clearTimeout(timer);
    }
    if (stage === "burst") {
      sfx.playExplosion();
      music.duck(2800);
      fireConfetti();
      const timer = window.setTimeout(() => {
        setStage("reveal");
        sfx.playReveal();
      }, BURST_MS);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [stage]);

  useEffect(() => {
    if (replay) sfx.playReveal();
  }, [replay]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const body = (() => {
    switch (content.kind) {
      case "photo":
        return <PhotoContent content={content} master={master} />;
      case "video":
        return <VideoContent content={content} master={master} />;
      case "audio":
        return <AudioContent content={content} master={master} />;
      case "letter":
        return <LetterContent content={content} master={master} />;
      case "spotify":
        return <SpotifyContent content={content} master={master} />;
      case "coupon":
        return (
          <CouponContent
            content={content}
            redeemedAt={redeemedAt}
            onRedeem={() => onRedeem(day)}
          />
        );
      case "quiz":
        return (
          <QuizContent
            content={content}
            solved={solved}
            onSolved={() => onSolved(day)}
            redeemedAt={redeemedAt}
            onRedeem={() => onRedeem(day)}
          />
        );
      case "scratch":
        return (
          <ScratchContent
            content={content}
            solved={solved}
            onSolved={() => onSolved(day)}
            redeemedAt={redeemedAt}
            onRedeem={() => onRedeem(day)}
          />
        );
      default:
        return null;
    }
  })();

  return (
    <motion.div
      className={`reveal-overlay ${stage === "burst" ? "is-bursting" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Regalo del día ${day}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {stage === "charge" && (
        <motion.div
          className="charge"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="charge-rings" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          <motion.div
            className="charge-gift"
            initial={{ scale: 0.9 }}
            animate={{
              scale: [0.9, 0.98, 0.94, 1.04, 0.98, 1.1, 1.02, 1.16],
              rotate: [0, -1.6, 1.6, -2.2, 2.2, -1.4, 1.4, 0],
            }}
            transition={{ duration: CHARGE_MS / 1000, ease: "easeIn" }}
          >
            <div className="box-body charge-box">
              <div className="box-inner">
                <div className="box-lid" />
                <div className="box-face">
                  <span className="box-day">{day}</span>
                  <span className="box-month">diciembre</span>
                </div>
                <div className="box-ribbon-v" aria-hidden="true" />
                <div className="box-ribbon-h" aria-hidden="true" />
              </div>
              <div className="box-bow" aria-hidden="true">
                <i />
                <i />
                <b />
              </div>
            </div>
          </motion.div>

          <p className="charge-title">Día {day}</p>
          <p className="charge-sub">
            Algo especial está a punto de salir de esta caja…
          </p>
          <div className="charge-ticks" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </motion.div>
      )}

      {stage === "burst" && <div className="burst-flash" aria-hidden="true" />}

      {stage === "reveal" && (
        <motion.div
          className="reveal-shell"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.article
            className="reveal-card"
            initial={{ opacity: 0, y: 150, scale: 0.7, rotateX: 24 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            transition={{ type: "spring", stiffness: 165, damping: 17, mass: 0.9 }}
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
              ¡Felicidades!
            </div>

            <header className="reveal-head">
              <span className="reveal-day">Día {day}</span>
              {content.kind !== "coupon" && (
                <>
                  <h2 className="reveal-title">{content.title}</h2>
                  {"subtitle" in content && content.subtitle && (
                    <p className="reveal-sub">{content.subtitle}</p>
                  )}
                </>
              )}
            </header>

            <div className="reveal-body">{body}</div>

            <footer className="reveal-foot">
              <span className="reveal-foot-heart" aria-hidden="true">
                ❤
              </span>
              <span>
                {replay
                  ? "Puedes volver a abrirlo cuando quieras"
                  : "Guardado para siempre en tu calendario"}
              </span>
            </footer>
          </motion.article>
        </motion.div>
      )}
    </motion.div>
  );
}
