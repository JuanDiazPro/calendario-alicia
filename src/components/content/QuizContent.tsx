import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import type { CouponDay, QuizDay } from "../../types";
import { sfx } from "../../lib/audio";
import { CouponContent } from "./cards";

interface QuizContentProps {
  content: QuizDay;
  solved: boolean;
  onSolved: () => void;
  redeemedAt?: number;
  onRedeem: () => void;
}

const LETTERS = ["A", "B", "C", "D", "E"];

function smallCelebration(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  confetti({
    particleCount: 90,
    spread: 80,
    startVelocity: 38,
    origin: { x: 0.5, y: 0.58 },
    colors: ["#f7e3b4", "#e6c37c", "#c9963f", "#e0455a", "#fff6e3"],
    zIndex: 1300,
    ticks: 160,
  });
}

export default function QuizContent({
  content,
  solved,
  onSolved,
  redeemedAt,
  onRedeem,
}: QuizContentProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "right" | "wrong">("idle");
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  if (solved) {
    const prize: CouponDay = {
      kind: "coupon",
      title: content.prize.title,
      description: content.prize.description,
      emoji: content.prize.emoji,
      note: content.prize.note,
    };
    return (
      <div className="quiz quiz--won">
        <motion.p
          className="quiz-won"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          ¡Premio desbloqueado! ❤
        </motion.p>
        <CouponContent
          content={prize}
          redeemedAt={redeemedAt}
          onRedeem={onRedeem}
        />
      </div>
    );
  }

  const question = content.questions[index];
  const total = content.questions.length;

  const choose = (option: number) => {
    if (status !== "idle") return;

    if (option !== question.answer) {
      setSelected(option);
      setStatus("wrong");
      sfx.playLocked();
      const timer = window.setTimeout(() => {
        setStatus("idle");
        setSelected(null);
      }, 900);
      timers.current.push(timer);
      return;
    }

    setSelected(option);
    setStatus("right");
    sfx.playSuccess();

    const timer = window.setTimeout(() => {
      if (index + 1 < total) {
        setIndex(index + 1);
        setStatus("idle");
        setSelected(null);
        return;
      }
      smallCelebration();
      sfx.playReveal();
      onSolved();
    }, 950);
    timers.current.push(timer);
  };

  return (
    <div className="quiz">
      <div className="quiz-top">
        <span className="quiz-step">
          Pregunta {index + 1} de {total}
        </span>
        <div className="quiz-dots" aria-hidden="true">
          {content.questions.map((_, dotIndex) => (
            <span
              key={dotIndex}
              className={`quiz-dot ${dotIndex < index ? "is-done" : ""} ${dotIndex === index ? "is-current" : ""}`}
            />
          ))}
        </div>
      </div>

      {index === 0 && content.intro && (
        <p className="quiz-intro">{content.intro}</p>
      )}

      <motion.h3
        className="quiz-question"
        key={index}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        {question.question}
      </motion.h3>

      <div className="quiz-options">
        {question.options.map((option, optionIndex) => {
          const state =
            selected === optionIndex
              ? status === "right"
                ? "is-right"
                : status === "wrong"
                  ? "is-wrong"
                  : ""
              : "";
          return (
            <button
              key={option}
              type="button"
              className={`quiz-option ${state}`}
              onClick={() => choose(optionIndex)}
              disabled={status === "right"}
            >
              <span className="quiz-letter" aria-hidden="true">
                {LETTERS[optionIndex] ?? "?"}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      <p className="quiz-feedback" aria-live="polite">
        {status === "wrong" && "Uy… esa no es. Inténtalo otra vez, mi amor."}
        {status === "right" && "¡Sí! Esa es. ❤"}
        {status === "idle" && "Acierta las tres y te llevas el premio."}
      </p>
    </div>
  );
}
