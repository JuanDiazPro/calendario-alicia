import { motion } from "framer-motion";
import GiftBox from "./GiftBox";
import type { CalendarConfig, Prefs } from "../types";
import {
  buildDays,
  formatCountdown,
  isUnlocked,
  msUntilUnlock,
} from "../lib/date";

interface CalendarProps {
  config: CalendarConfig;
  now: Date;
  opened: number[];
  preview: boolean;
  allUnlocked: boolean;
  prefs: Prefs;
  musicBlocked: boolean;
  onOpen: (day: number, replay: boolean) => void;
  onLocked: (day: number) => void;
  onToggleMusic: () => void;
  onToggleEffects: () => void;
  onEnableMusic: () => void;
  onLogout: () => void;
}

function IconMusic({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 18V6.5l9-2v11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.6" cy="18" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="15.6" cy="15.5" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      {off && (
        <path d="M4 4 20 20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

function IconSound({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 9.5v5h3.4L12 18V6L7.4 9.5H4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {off ? (
        <path d="m16 9 5 6m0-6-5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function IconLogout() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M14 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Calendar({
  config,
  now,
  opened,
  preview,
  allUnlocked,
  prefs,
  musicBlocked,
  onOpen,
  onLocked,
  onToggleMusic,
  onToggleEffects,
  onEnableMusic,
  onLogout,
}: CalendarProps) {
  const days = buildDays(config.startDay, config.endDay);
  const canOpen = (day: number) =>
    allUnlocked || preview || isUnlocked(day, config.year, now);
  const nextLocked = days.find((day) => !allUnlocked && !preview && !isUnlocked(day, config.year, now));
  const openedCount = days.filter(
    (day) => opened.includes(day) && canOpen(day),
  ).length;

  return (
    <main className="calendar-page">
      <div className="cal-controls">
        <button
          type="button"
          className={`icon-btn ${prefs.music ? "is-on" : ""}`}
          onClick={onToggleMusic}
          aria-pressed={prefs.music}
          aria-label={prefs.music ? "Apagar música" : "Encender música"}
          title={prefs.music ? "Apagar música" : "Encender música"}
        >
          <IconMusic off={!prefs.music} />
        </button>
        <button
          type="button"
          className={`icon-btn ${prefs.effects ? "is-on" : ""}`}
          onClick={onToggleEffects}
          aria-pressed={prefs.effects}
          aria-label={prefs.effects ? "Silenciar efectos" : "Activar efectos"}
          title={prefs.effects ? "Silenciar efectos" : "Activar efectos"}
        >
          <IconSound off={!prefs.effects} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onLogout}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <IconLogout />
        </button>
      </div>

      <header className="cal-header">
        <motion.p
          className="cal-kicker"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          {config.startDay} — {config.endDay} de diciembre · {config.year}
        </motion.p>
        <motion.h1
          className="cal-title"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.7 }}
        >
          Calendario de Adviento
        </motion.h1>
        <motion.p
          className="cal-for"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          para <span>{config.recipient}</span>
        </motion.p>

        <motion.p
          className="cal-hint"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
        >
          {allUnlocked
            ? "Modo creador: ves los 17 días abiertos para revisarlos. Alicia los verá abrirse a medianoche."
            : "Cada caja se abre sola a medianoche. Toca la del día para descubrir lo que guarda."}
        </motion.p>

        <div className="cal-progress" aria-label={`${openedCount} de ${days.length} sorpresas abiertas`}>
          <div className="cal-hearts" aria-hidden="true">
            {days.map((day) => (
              <span
                key={day}
                className={`cal-heart ${opened.includes(day) && canOpen(day) ? "is-filled" : ""}`}
              >
                ♥
              </span>
            ))}
          </div>
          <span className="cal-progress-text">
            {openedCount} de {days.length} sorpresas abiertas
          </span>
        </div>
      </header>

      {preview && (
        <p className="preview-badge">Vista previa local · todos los días abiertos</p>
      )}

      {!preview && allUnlocked && (
        <p className="preview-badge">Modo creador · todo desbloqueado</p>
      )}

      <section className="calendar-grid" aria-label="Días del calendario">
        {days.map((day) => (
          <GiftBox
            key={day}
            day={day}
            year={config.year}
            now={now}
            unlocked={canOpen(day)}
            opened={opened.includes(day)}
            onOpen={(value) => onOpen(value, opened.includes(value))}
            onLocked={onLocked}
          />
        ))}
      </section>

      {nextLocked !== undefined && (
        <p className="cal-next">
          La próxima caja se abre en{" "}
          <strong>{formatCountdown(msUntilUnlock(nextLocked, config.year, now))}</strong>
        </p>
      )}

      {musicBlocked && (
        <button type="button" className="music-prompt" onClick={onEnableMusic}>
          ♫ Activar la música
        </button>
      )}

      <footer className="cal-foot">
        <span>Con amor, Juan</span>
        <span className="cal-foot-heart" aria-hidden="true">❤</span>
        <span>Navidad {config.year}</span>
      </footer>
    </main>
  );
}
