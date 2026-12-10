import { motion } from "framer-motion";

export default function MobileGate() {
  return (
    <main className="login">
      <motion.div
        className="login-card gate-card"
        initial={{ opacity: 0, y: 26, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="gate-icon" aria-hidden="true">
          <svg viewBox="0 0 140 100">
            <defs>
              <linearGradient id="gateGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f7e3b4" />
                <stop offset="0.55" stopColor="#e6c37c" />
                <stop offset="1" stopColor="#b9853a" />
              </linearGradient>
            </defs>
            <rect
              x="18"
              y="12"
              width="104"
              height="66"
              rx="7"
              fill="none"
              stroke="url(#gateGold)"
              strokeWidth="2.6"
            />
            <path
              d="M6 84h128M52 84l4 6h28l4-6"
              fill="none"
              stroke="url(#gateGold)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M70 61S50 49 50 38.5C50 32 54.6 28 59.6 28c3.4 0 6.4 1.8 7.4 4.2 1-2.4 4-4.2 7.4-4.2 5 0 9.6 4 9.6 10.5C84 49 70 61 70 61z"
              fill="url(#gateGold)"
            />
            <circle cx="70" cy="42" r="20" fill="none" stroke="rgba(230,195,124,0.18)" />
          </svg>
        </div>

        <p className="login-kicker">Solo en computadora</p>
        <h1 className="gate-title">Mi amor, ábrelo en tu compu</h1>
        <p className="login-sub">
          Este calendario está pensado para verse en grande y guarda cosas que
          solo quiero que veas ahí. Por favor, entra desde tu laptop o
          computadora: tu sorpresa te está esperando.
        </p>

        <p className="gate-foot">Te espero ahí · 💻 ❤️</p>
      </motion.div>
    </main>
  );
}
