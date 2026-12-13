import { decryptJson, decryptWithKey, type Keyring } from "./crypto";
import type { CalendarConfig, MediaRef } from "../types";

const base = import.meta.env.BASE_URL;

function contentUrl(path: string): string {
  return new URL(`${base}secret/${path}`, window.location.href).toString();
}

function versionedUrl(path: string): string {
  const url = new URL(contentUrl(path));
  url.searchParams.set("v", __BUILD_ID__);
  return url.toString();
}

export async function loadKeyring(): Promise<Keyring> {
  const response = await fetch(versionedUrl("keyring.json"), {
    cache: "no-cache",
  });
  if (!response.ok) throw new Error("No se pudo cargar el calendario");
  return (await response.json()) as Keyring;
}

export async function openContent(master: CryptoKey): Promise<CalendarConfig> {
  const response = await fetch(versionedUrl("data.enc"), { cache: "no-cache" });
  if (!response.ok) throw new Error("No se pudo cargar el contenido");
  const bytes = new Uint8Array(await response.arrayBuffer());
  return decryptJson<CalendarConfig>(master, bytes);
}

const mediaCache = new Map<string, string>();

export async function getMediaUrl(master: CryptoKey, ref: MediaRef): Promise<string> {
  const cached = mediaCache.get(ref.id);
  if (cached) return cached;
  const response = await fetch(contentUrl(`media/${ref.id}.enc`));
  if (!response.ok) throw new Error(`No se pudo cargar ${ref.name}`);
  const encrypted = new Uint8Array(await response.arrayBuffer());
  const bytes = await decryptWithKey(master, encrypted);
  const blob = new Blob([bytes as unknown as BlobPart], { type: ref.mime });
  const url = URL.createObjectURL(blob);
  mediaCache.set(ref.id, url);
  return url;
}

export function clearMediaCache(): void {
  for (const url of mediaCache.values()) URL.revokeObjectURL(url);
  mediaCache.clear();
}

export function spotifyEmbedUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    const parts = url.pathname.split("/").filter(Boolean);
    const type = parts[0];
    const id = parts[1];
    if (
      url.hostname !== "open.spotify.com" ||
      !id ||
      !["track", "album", "playlist", "episode", "artist"].includes(type)
    ) {
      return null;
    }
    return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
  } catch {
    return null;
  }
}
