import { motion, useAnimation } from "framer-motion";
import {
  formatCountdown,
  isToday,
  msUntilUnlock,
  unlockLabel,
} from "../lib/date";

interface GiftBoxProps {
  day: number;
  year: number;
  now: Date;
  unlocked: boolean;
  opened: boolean;
  onOpen: (day: number) => void;
  onLocked: (day: number) => void;
}

export default function GiftBox({
  day,
  year,
  now,
  unlocked,
  opened,
  onOpen,
  onLocked,
}: GiftBoxProps) {
  const controls = useAnimation();
  const remaining = msUntilUnlock(day, year, now);
  const today = isToday(day, year, now);

  const handleClick = async () => {
    if (!unlocked) {
      onLocked(day);
      await controls.start({
        x: [0, -7, 7, -5, 5, -2, 0],
        transition: { duration: 0.42 },
      });
      return;
    }
    onOpen(day);
  };

  return (
    <motion.button
      type="button"
      animate={controls}
      onClick={handleClick}
      className={[
        "box",
        unlocked ? "is-unlocked" : "is-locked",
        opened ? "is-opened" : "",
        today && unlocked ? "is-today" : "",
        day === 25 ? "is-final" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={
        opened
          ? `Día ${day}, ya abierto. Toca para volver a verlo.`
          : unlocked
            ? `Día ${day}, listo para abrir.`
            : `Día ${day}, bloqueado. ${unlockLabel(day)}.`
      }
    >
      <div className="box-float">
        <div className="box-body">
          <div className="box-inner">
            <div className="box-lid" />
            <div className="box-face">
              <span className="box-day">{day}</span>
              <span className="box-month">diciembre</span>
            </div>
            <div className="box-ribbon-v" aria-hidden="true" />
            <div className="box-ribbon-h" aria-hidden="true" />

            {!unlocked && (
              <div className="box-locked">
                <svg viewBox="0 0 24 24" className="box-lock" aria-hidden="true">
                  <rect
                    x="5"
                    y="10.5"
                    width="14"
                    height="9.5"
                    rx="2.4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
                <span className="box-countdown">{formatCountdown(remaining)}</span>
              </div>
            )}

            {opened && (
              <span className="box-check" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path
                    d="m5 12.5 4.5 4.5L19 7.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}

            {today && unlocked && <span className="box-today">hoy</span>}
          </div>

          <div className="box-bow" aria-hidden="true">
            <i />
            <i />
            <b />
          </div>
        </div>
      </div>
    </motion.button>
  );
}
