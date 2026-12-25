import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Calendar from "./components/Calendar";
import FestiveBackground from "./components/FestiveBackground";
import FinaleModal from "./components/FinaleModal";
import Login from "./components/Login";
import MobileGate from "./components/MobileGate";
import RevealModal from "./components/RevealModal";
import SeeYouOverlay from "./components/SeeYouOverlay";
import { clearMediaCache, loadKeyring, openContent } from "./lib/api";
import { music, sfx } from "./lib/audio";
import {
  exportKeyRaw,
  fromB64,
  importMasterKey,
  toB64,
  unlockMasterKey,
} from "./lib/crypto";
import {
  buildDays,
  currentNow,
  isDevPreview,
  isUnlocked,
  unlockLabel,
} from "./lib/date";
import { isMobileDevice } from "./lib/device";
import {
  clearSession,
  getOpened,
  getPrefs,
  getRedeemed,
  getSolvedQuizzes,
  loadSession,
  markOpened,
  redeem,
  savePrefs,
  saveSession,
  solveQuiz,
} from "./lib/storage";
import type { CalendarConfig, Prefs } from "./types";
import { checkForUpdate } from "./lib/version";

type Phase = "boot" | "login" | "app";

export default function App() {
  const [phase, setPhase] = useState<Phase>("boot");
  const [role, setRole] = useState<string | null>(null);
  const [master, setMaster] = useState<CryptoKey | null>(null);
  const [config, setConfig] = useState<CalendarConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [now, setNow] = useState<Date>(() => currentNow());
  const [opened, setOpened] = useState<number[]>(() => getOpened());
  const [redeemed, setRedeemed] = useState<Record<string, number>>(() =>
    getRedeemed(),
  );
  const [solvedQuizzes, setSolvedQuizzes] = useState<Record<string, number>>(
    () => getSolvedQuizzes(),
  );
  const [prefs, setPrefs] = useState<Prefs>(() => getPrefs());
  const [musicBlocked, setMusicBlocked] = useState(false);
  const [reveal, setReveal] = useState<{ day: number; replay: boolean } | null>(
    null,
  );
  const [showSeeYou, setShowSeeYou] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const preview = isDevPreview();
  const mobile = useMemo(isMobileDevice, []);
  const allUnlocked = role === "juan";

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const startMusic = useCallback(async () => {
    const ok = await music.start();
    setMusicBlocked(!ok);
  }, []);

  // Sesión guardada
  useEffect(() => {
    if (mobile) {
      setPhase("login");
      return;
    }
    let alive = true;
    const session = loadSession();
    if (!session) {
      setPhase("login");
      return;
    }
    (async () => {
      try {
        const key = await importMasterKey(fromB64(session.keyB64));
        const loaded = await openContent(key);
        if (!alive) return;
        setMaster(key);
        setConfig(loaded);
        setRole(session.user);
        setPhase("app");
      } catch {
        clearSession();
        if (alive) setPhase("login");
      }
    })();
    return () => {
      alive = false;
    };
  }, [mobile]);

  // Reloj
  useEffect(() => {
    const timer = window.setInterval(() => setNow(currentNow()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Preferencias
  useEffect(() => {
    sfx.setEnabled(prefs.effects);
    music.enabled = prefs.music;
    savePrefs(prefs);
  }, [prefs]);

  // Música al entrar
  useEffect(() => {
    if (phase !== "app") return;
    if (prefs.music) void startMusic();
    else music.stop(0);
  }, [phase, prefs.music, startMusic]);

  // Pausar música al cambiar de pestaña
  useEffect(() => {
    const onVisibility = () => music.handleVisibility(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Buscar actualizaciones al entrar y al volver a la pestaña
  useEffect(() => {
    if (mobile) return;
    let lastCheck = 0;
    const run = () => {
      if (document.querySelector(".reveal-overlay")) return;
      const time = Date.now();
      if (time - lastCheck < 15_000) return;
      lastCheck = time;
      void checkForUpdate();
    };
    run();
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", run);
    const timer = window.setInterval(run, 5 * 60 * 1000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", run);
      window.clearInterval(timer);
    };
  }, [mobile]);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const handleLogin = async (user: string, password: string) => {
    setBusy(true);
    setLoginError("");
    try {
      sfx.init();
      const keyring = await loadKeyring();
      const key = await unlockMasterKey(keyring, user.toLowerCase(), password);
      const loaded = await openContent(key);
      setMaster(key);
      setConfig(loaded);
      setRole(user.toLowerCase());
      saveSession({
        user: user.toLowerCase(),
        keyB64: toB64(await exportKeyRaw(key)),
        since: Date.now(),
      });
      setPhase("app");
      setOpened(getOpened());
      sfx.playSuccess();
      if (prefs.music) void startMusic();
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : "No se pudo entrar",
      );
      sfx.playLocked();
    } finally {
      setBusy(false);
    }
  };

  const handleOpen = useCallback(
    (day: number, replay: boolean) => {
      if (!config) return;
      if (!allUnlocked && !preview && !isUnlocked(day, config.year, currentNow())) {
        sfx.playLocked();
        showToast(unlockLabel(day));
        return;
      }
      if (!replay) {
        setOpened(markOpened(day));
      }
      sfx.playOpen();
      setReveal({ day, replay });
    },
    [allUnlocked, config, preview, showToast],
  );

  const handleLocked = useCallback(
    (day: number) => {
      sfx.playLocked();
      showToast(unlockLabel(day));
    },
    [showToast],
  );

  const handleRedeem = (day: number) => {
    setRedeemed(redeem(day));
    sfx.playStamp();
    showToast("Vale canjeado. Reclámalo cuando quieras ❤");
  };

  const handleSolved = (day: number) => {
    setSolvedQuizzes(solveQuiz(day));
    showToast("¡Premio desbloqueado! Reclámalo cuando quieras ❤");
  };

  const toggleMusic = () => {
    const next = !prefs.music;
    setPrefs({ ...prefs, music: next });
    music.enabled = next;
    if (next) {
      void music.start().then((ok) => setMusicBlocked(!ok));
    } else {
      music.stop();
      setMusicBlocked(false);
    }
  };

  const toggleEffects = () => {
    const next = !prefs.effects;
    setPrefs({ ...prefs, effects: next });
    sfx.setEnabled(next);
    if (next) sfx.playTap();
  };

  const enableMusic = async () => {
    setPrefs({ ...prefs, music: true });
    music.enabled = true;
    await startMusic();
  };

  const handleLogout = () => {
    music.stop(400);
    clearSession();
    clearMediaCache();
    setRole(null);
    setMaster(null);
    setConfig(null);
    setReveal(null);
    setShowSeeYou(false);
    setLoginError("");
    setPhase("login");
  };

  const closeReveal = useCallback(() => {
    setReveal(null);
    sfx.playTap();
  }, []);

  const closeFinale = useCallback(() => {
    setReveal(null);
    sfx.playTap();
    if (!config) return;
    const days = buildDays(config.startDay, config.endDay);
    if (days.every((day) => opened.includes(day))) {
      window.setTimeout(() => setShowSeeYou(true), 420);
    }
  }, [config, opened]);

  const revealContent =
    reveal && config ? config.days[String(reveal.day)] : undefined;

  if (mobile) {
    return (
      <>
        <FestiveBackground />
        <MobileGate />
      </>
    );
  }

  return (
    <>
      <FestiveBackground />

      {phase === "boot" && (
        <main className="boot" aria-live="polite">
          <motion.span
            className="boot-heart"
            animate={{ scale: [1, 1.14, 1], opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden="true"
          >
            ❤
          </motion.span>
          <p>Preparando tu calendario…</p>
        </main>
      )}

      {phase === "login" && (
        <Login busy={busy} error={loginError} onSubmit={handleLogin} />
      )}

      {phase === "app" && config && (
        <Calendar
          config={config}
          now={now}
          opened={opened}
          preview={preview}
          allUnlocked={allUnlocked}
          prefs={prefs}
          musicBlocked={musicBlocked}
          onOpen={handleOpen}
          onLocked={handleLocked}
          onToggleMusic={toggleMusic}
          onToggleEffects={toggleEffects}
          onEnableMusic={enableMusic}
          onLogout={handleLogout}
        />
      )}

      <AnimatePresence>
        {reveal && revealContent && master && (
          revealContent.kind === "finale" ? (
            <FinaleModal
              key={reveal.day}
              content={revealContent}
              recipient={config?.recipient ?? "Alicia"}
              replay={reveal.replay}
              master={master}
              onClose={closeFinale}
            />
          ) : (
            <RevealModal
              key={reveal.day}
              day={reveal.day}
              content={revealContent}
              replay={reveal.replay}
              master={master}
              redeemedAt={redeemed[String(reveal.day)]}
              solved={Boolean(solvedQuizzes[String(reveal.day)])}
              onSolved={handleSolved}
              onRedeem={handleRedeem}
              onClose={closeReveal}
            />
          )
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSeeYou && config && (
          <SeeYouOverlay
            key="see-you"
            recipient={config.recipient}
            onClose={() => setShowSeeYou(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
