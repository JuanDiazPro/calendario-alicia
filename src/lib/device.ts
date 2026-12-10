/**
 * Detecta si la visita viene de un teléfono o tablet.
 *
 * Se es conservador a propósito: solo bloquea dispositivos que se identifican
 * claramente como móviles, para no dejar fuera portátiles con pantalla táctil.
 */
export function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;

  const ua = navigator.userAgent || "";

  if (
    /Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Opera Mini|webOS|BlackBerry|PlayBook|Kindle|Silk/i.test(
      ua,
    )
  ) {
    return true;
  }

  // iPadOS 13+ se presenta como Macintosh, pero con pantalla táctil.
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) {
    return true;
  }

  const uaData = (
    navigator as Navigator & { userAgentData?: { mobile?: boolean } }
  ).userAgentData;
  if (uaData?.mobile) return true;

  return false;
}
