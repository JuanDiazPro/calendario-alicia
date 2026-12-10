import { useEffect } from "react";
import Lights from "./Lights";
import Snowfall from "./Snowfall";

const HEART_COLORS = ["#e0455a", "#f08a97", "#e6c37c", "#fdf6e9"];

export default function FestiveBackground() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onPointerDown = (event: PointerEvent) => {
      const heart = document.createElement("span");
      heart.className = "click-heart";
      heart.textContent = Math.random() > 0.5 ? "❤" : "♡";
      heart.style.left = `${event.clientX}px`;
      heart.style.top = `${event.clientY}px`;
      heart.style.color = HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];
      heart.style.fontSize = `${12 + Math.random() * 14}px`;
      heart.style.setProperty("--drift", `${(Math.random() - 0.5) * 90}px`);
      document.body.appendChild(heart);
      window.setTimeout(() => heart.remove(), 1700);
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <div className="festive-bg" aria-hidden="true">
      <div className="glow glow--top" />
      <div className="glow glow--left" />
      <div className="glow glow--right" />
      <Lights />
      <Snowfall />
      <div className="grain" />
    </div>
  );
}
