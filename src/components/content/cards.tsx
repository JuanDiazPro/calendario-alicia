import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import type {
  AudioDay,
  CouponDay,
  LetterDay,
  PhotoDay,
  SpotifyDay,
  VideoDay,
} from "../../types";
import { useMediaUrl } from "./useMediaUrl";
import { music } from "../../lib/audio";

interface ContentProps<T> {
  content: T;
  master: CryptoKey;
}

function DownloadButton({
  href,
  name,
  children,
}: {
  href: string;
  name: string;
  children: ReactNode;
}) {
  return (
    <a className="btn btn--gold btn--sm" href={href} download={name}>
      {children}
    </a>
  );
}

function Skeleton() {
  return (
    <div className="skeleton" role="status" aria-label="Cargando">
      <span className="skeleton-shine" />
    </div>
  );
}

export function PhotoContent({ content, master }: ContentProps<PhotoDay>) {
  const { url, loading, error } = useMediaUrl(master, content.media);

  return (
    <div className="photo">
      <div className="photo-frame">
        {loading && <Skeleton />}
        {error && <p className="media-error">No se pudo cargar la imagen.</p>}
        {url && (
          <motion.img
            src={url}
            alt={content.title}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          />
        )}
      </div>
      {content.text && <p className="content-text">{content.text}</p>}
      <div className="content-actions">
        {url && (
          <>
            <DownloadButton href={url} name={content.media.name}>
              Descargar foto
            </DownloadButton>
            <a
              className="btn btn--ghost btn--sm"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              Ver en grande
            </a>
          </>
        )}
      </div>
    </div>
  );
}

export function VideoContent({ content, master }: ContentProps<VideoDay>) {
  const { url, loading, error } = useMediaUrl(master, content.media);

  return (
    <div className="video">
      <div className="video-frame">
        {loading && <Skeleton />}
        {error && <p className="media-error">No se pudo cargar el vídeo.</p>}
        {url && <video src={url} controls playsInline preload="metadata" />}
      </div>
      {content.text && <p className="content-text">{content.text}</p>}
      {url && (
        <div className="content-actions">
          <DownloadButton href={url} name={content.media.name}>
            Descargar vídeo
          </DownloadButton>
        </div>
      )}
    </div>
  );
}

const WAVE_BARS = [
  18, 34, 52, 40, 70, 88, 60, 46, 72, 96, 64, 50, 82, 58, 36, 66, 90, 54, 42,
  74, 48, 30, 56, 24,
];

export function AudioContent({ content, master }: ContentProps<AudioDay>) {
  const { url, loading, error } = useMediaUrl(master, content.media);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);

  useEffect(() => () => music.release(), []);

  const durationLabel =
    duration && Number.isFinite(duration) && duration > 0
      ? `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, "0")}`
      : null;

  return (
    <div className="audio-card">
      <div className={`audio-panel ${playing ? "is-playing" : ""}`}>
        <div className="audio-top">
          <span className="audio-mic" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <rect
                x="9"
                y="3"
                width="6"
                height="11"
                rx="3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="audio-meta">
            <span className="audio-kicker">Nota de voz</span>
            <span className="audio-name">Un mensaje para ti, mi amor</span>
          </div>
          {durationLabel && <span className="audio-duration">{durationLabel}</span>}
        </div>

        <div className="audio-wave" aria-hidden="true">
          {WAVE_BARS.map((height, index) => (
            <span
              key={index}
              style={{
                height: `${height}%`,
                animationDelay: `${(index % 8) * 0.09}s`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="audio-player">
        {loading && <Skeleton />}
        {error && <p className="media-error">No se pudo cargar el audio.</p>}
        {url && (
          <audio
            controls
            preload="metadata"
            src={url}
            onPlay={() => {
              setPlaying(true);
              music.hold();
            }}
            onPause={() => {
              setPlaying(false);
              music.release();
            }}
            onEnded={() => {
              setPlaying(false);
              music.release();
            }}
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
          />
        )}
      </div>

      {content.text && <p className="content-text">{content.text}</p>}

      {url && (
        <div className="content-actions">
          <DownloadButton href={url} name={content.media.name}>
            Descargar audio
          </DownloadButton>
        </div>
      )}
    </div>
  );
}

export function LetterContent({ content, master }: ContentProps<LetterDay>) {  const { url, loading } = useMediaUrl(master, content.pdf);
  const paragraphs = content.text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const textUrl = useMemo(
    () =>
      URL.createObjectURL(
        new Blob([content.text], { type: "text/plain;charset=utf-8" }),
      ),
    [content.text],
  );
  useEffect(() => () => URL.revokeObjectURL(textUrl), [textUrl]);

  return (
    <div className="letter">
      <div className="letter-paper">
        {paragraphs.map((paragraph, index) => (
          <motion.p
            key={index}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.09, duration: 0.5 }}
          >
            {paragraph}
          </motion.p>
        ))}
        {content.signature && (
          <motion.p
            className="letter-signature"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 + paragraphs.length * 0.09 }}
          >
            {content.signature}
          </motion.p>
        )}
      </div>

      <div className="content-actions">
        {content.pdf && url && (
          <>
            <a
              className="btn btn--gold btn--sm"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              Ver carta original
            </a>
            <DownloadButton href={url} name={content.pdf.name}>
              Descargar PDF
            </DownloadButton>
          </>
        )}
        {content.pdf && loading && (
          <span className="content-loading">Preparando la carta…</span>
        )}
        <a
          className="btn btn--ghost btn--sm"
          href={textUrl}
          download={`carta-dia-${content.title}.txt`}
        >
          Descargar texto
        </a>
      </div>
    </div>
  );
}

export function SpotifyContent({ content, master }: ContentProps<SpotifyDay>) {
  const cover = useMediaUrl(master, content.cover);

  return (
    <div className="spotify">
      <a
        className="spotify-cover"
        href={content.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Escuchar ${content.title} en Spotify`}
      >
        {cover.loading && <Skeleton />}
        {cover.error && <p className="media-error">No se pudo cargar la portada.</p>}
        {cover.url && (
          <motion.img
            src={cover.url}
            alt={`Portada de ${content.title}`}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          />
        )}
        <span className="spotify-play" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
          </svg>
        </span>
      </a>

      {content.note && <p className="content-text">{content.note}</p>}

      <div className="content-actions">
        <a
          className="btn btn--gold btn--sm"
          href={content.url}
          target="_blank"
          rel="noreferrer"
        >
          Escuchar en Spotify
        </a>
      </div>
    </div>
  );
}

export function CouponContent({
  content,
  redeemedAt,
  onRedeem,
  hideActions = false,
}: {
  content: CouponDay;
  redeemedAt?: number;
  onRedeem: () => void;
  hideActions?: boolean;
}) {
  const redeemed = Boolean(redeemedAt);

  return (
    <div className="coupon-wrap">
      <div className={`coupon ${redeemed ? "is-redeemed" : ""}`}>
        <div className="coupon-notches" aria-hidden="true" />
        <span className="coupon-emoji" aria-hidden="true">
          {content.emoji ?? "🎁"}
        </span>
        <p className="coupon-kicker">Vale canjeable</p>
        <h3 className="coupon-title">{content.title}</h3>
        <p className="coupon-desc">{content.description}</p>
        {content.note && <p className="coupon-note">{content.note}</p>}
        <div className="coupon-divider" aria-hidden="true">
          <span>✂</span>
        </div>
        <p className="coupon-foot">Válido para siempre · sin caducidad</p>

        {redeemed && (
          <motion.span
            className="coupon-stamp"
            initial={{ opacity: 0, scale: 2.4, rotate: -34 }}
            animate={{ opacity: 0.9, scale: 1, rotate: -14 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
          >
            Canjeado
          </motion.span>
        )}
      </div>

      {!hideActions && (
        <div className="content-actions">
          {redeemed ? (
            <p className="coupon-redeemed-text">
              Canjeado el{" "}
              {new Date(redeemedAt as number).toLocaleDateString("es-ES", {
                day: "numeric",
                month: "long",
              })}
              . Puedes volver a pedirlo cuando quieras.
            </p>
          ) : (
            <button
              type="button"
              className="btn btn--gold btn--sm"
              onClick={onRedeem}
            >
              Canjear este vale
            </button>
          )}
        </div>
      )}
    </div>
  );
}
