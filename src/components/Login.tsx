import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { sfx } from "../lib/audio";

interface LoginProps {
  busy: boolean;
  error: string;
  onSubmit: (user: string, password: string) => void;
}

export default function Login({ busy, error, onSubmit }: LoginProps) {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [touched, setTouched] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!user.trim() || !password) {
      setTouched(true);
      sfx.playLocked();
      return;
    }
    sfx.playTap();
    onSubmit(user.trim(), password);
  };

  return (
    <main className="login">
      <motion.div
        className="login-card"
        initial={{ opacity: 0, y: 26, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="login-heart" aria-hidden="true">
          <svg viewBox="0 0 100 90" className="login-heart-svg">
            <defs>
              <linearGradient id="heartGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f7e3b4" />
                <stop offset="0.55" stopColor="#e6c37c" />
                <stop offset="1" stopColor="#b9853a" />
              </linearGradient>
            </defs>
            <path
              d="M50 82S8 56 8 30C8 15 19 6 31 6c8 0 15 4 19 10 4-6 11-10 19-10 12 0 23 9 23 24 0 26-42 52-42 52z"
              fill="url(#heartGold)"
            />
            <path
              d="M50 82S8 56 8 30C8 15 19 6 31 6c8 0 15 4 19 10 4-6 11-10 19-10 12 0 23 9 23 24 0 26-42 52-42 52z"
              fill="none"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1"
            />
          </svg>
        </div>

        <p className="login-kicker">9 — 25 de diciembre</p>
        <h1 className="login-name">Para Alicia</h1>
        <p className="login-sub">
          Un calendario de adviento hecho solo para ti.
          <br />
          Cada día guarda algo que quiero decirte o regalarte.
        </p>

        <form className="login-form" onSubmit={submit} noValidate>
          <label className="field">
            <span className="field-label">Usuario</span>
            <span className="field-input">
              <svg viewBox="0 0 24 24" className="field-icon" aria-hidden="true">
                <path
                  d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="text"
                name="username"
                autoComplete="username"
                spellCheck={false}
                placeholder="tu nombre y apellido"
                value={user}
                onChange={(event) => setUser(event.target.value)}
                aria-invalid={touched && !user.trim()}
              />
            </span>
          </label>

          <label className="field">
            <span className="field-label">Contraseña</span>
            <span className="field-input">
              <svg viewBox="0 0 24 24" className="field-icon" aria-hidden="true">
                <rect x="5" y="10" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <input
                type={visible ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="tu contraseña secreta"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={touched && !password}
              />
              <button
                type="button"
                className="field-eye"
                onClick={() => setVisible((value) => !value)}
                aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {visible ? "Ocultar" : "Ver"}
              </button>
            </span>
          </label>

          {error && (
            <motion.p
              className="login-error"
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0, x: [0, -6, 6, -4, 0] }}
              transition={{ duration: 0.4 }}
            >
              {error}
            </motion.p>
          )}

          <button className="btn btn--gold btn--block" type="submit" disabled={busy}>
            {busy ? (
              <span className="btn-loading">
                <span className="spinner" aria-hidden="true" />
                Abriendo…
              </span>
            ) : (
              <>
                Entrar al calendario <span aria-hidden="true">❤</span>
              </>
            )}
          </button>
        </form>

        <p className="login-foot">
          Hecho con amor <span aria-hidden="true">·</span> diciembre de 2026
        </p>
      </motion.div>
    </main>
  );
}
