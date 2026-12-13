const base = import.meta.env.BASE_URL;

function assetUrl(path: string): string {
  return new URL(`${base}${path}`, window.location.href).toString();
}

/**
 * Comprueba si hay una build más nueva publicada y recarga en ese caso.
 * Así Alicia ve siempre la última versión aunque el navegador tenga cacheado
 * el index.html o el CDN de GitHub Pages tarde en refrescar.
 */
export async function checkForUpdate(): Promise<boolean> {
  if (import.meta.env.DEV || typeof window === "undefined") return false;
  try {
    const url = new URL(assetUrl("version.json"));
    url.searchParams.set("t", String(Date.now()));
    const response = await fetch(url.toString(), { cache: "no-store" });
    if (!response.ok) return false;
    const data = (await response.json()) as { id?: string };
    if (!data.id || data.id === __BUILD_ID__) return false;

    const target = new URL(window.location.href);
    // Evita bucles si el CDN sirviera HTML viejo con la versión nueva en la URL.
    if (target.searchParams.get("v") === data.id) return false;
    target.searchParams.set("v", data.id);
    window.location.replace(target.toString());
    return true;
  } catch {
    // Sin conexión o archivo ausente: seguimos con lo que hay.
    return false;
  }
}
