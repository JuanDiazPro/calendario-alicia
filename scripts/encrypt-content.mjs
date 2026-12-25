/**
 * Cifra el contenido de `content/` y lo escribe en `public/secret/`.
 *
 * Entradas (NO se suben al repositorio):
 *   content/users.json   -> { "alicia": "...", "juan": "..." }
 *   content/config.json  -> días 9..25 con textos y nombres de archivo
 *   content/media/*      -> fotos, PDFs, vídeos...
 *
 * Salidas (cifradas, sí se publican):
 *   public/secret/keyring.json
 *   public/secret/data.enc
 *   public/secret/media/<id>.enc
 */

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createKeyring,
  decryptJson,
  encryptJson,
  encryptWithKey,
  exportKeyRaw,
  fromB64,
  importMasterKey,
  toB64,
  unlockMasterKey,
} from "../src/lib/crypto.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = path.join(root, "content");
const outDir = path.join(root, "public", "secret");
const mediaDir = path.join(contentDir, "media");

const MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".txt": "text/plain",
};

const log = (...args) => console.log("[contenido]", ...args);

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (error) {
    throw new Error(
      `No se pudo leer ${path.relative(root, file)}: ${error.message}\n` +
        "Revisa que el archivo exista y sea JSON válido.",
    );
  }
}

function mediaIdFor(name, bytes) {
  const hash = createHash("sha1").update(name).update(bytes).digest("hex");
  return "m" + hash.slice(0, 16);
}

const written = new Map();

async function encryptMedia(name, master) {
  if (written.has(name)) return written.get(name);
  const file = path.join(mediaDir, name);
  const bytes = await fs.readFile(file).catch(() => {
    throw new Error(`Falta el archivo content/media/${name}`);
  });
  const ext = path.extname(name).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) throw new Error(`Extensión no soportada: ${name}`);
  const id = mediaIdFor(name, bytes);
  const encrypted = await encryptWithKey(master, new Uint8Array(bytes));
  await fs.writeFile(path.join(outDir, "media", `${id}.enc`), encrypted);
  const ref = { id, name: path.basename(name), mime, size: bytes.length };
  written.set(name, ref);
  log(`  media ${name} -> ${id}.enc (${(bytes.length / 1024).toFixed(0)} KB)`);
  return ref;
}

async function main() {
  log("cifrando contenido…");

  const users = await readJson(path.join(contentDir, "users.json"));
  const config = await readJson(path.join(contentDir, "config.json"));

  if (!config.days || typeof config.days !== "object") {
    throw new Error("content/config.json necesita un objeto `days`");
  }

  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(path.join(outDir, "media"), { recursive: true });

  // La clave maestra se conserva entre builds para que las sesiones
  // abiertas sigan funcionando después de publicar contenido nuevo.
  const keyFile = path.join(contentDir, ".master.key");
  let master = null;
  let hadStoredKey = false;
  try {
    const stored = (await fs.readFile(keyFile, "utf8")).trim();
    master = await importMasterKey(fromB64(stored));
    hadStoredKey = true;
  } catch {
    master = null;
  }

  const created = await createKeyring(users, master ?? undefined);
  const keyring = created.keyring;
  master = created.master;

  if (!hadStoredKey) {
    await fs.writeFile(keyFile, toB64(await exportKeyRaw(master)), {
      mode: 0o600,
    });
    log("clave maestra nueva guardada en content/.master.key");
  }

  const outConfig = { ...config, days: {} };
  let mediaCount = 0;

  for (const [dayKey, day] of Object.entries(config.days)) {
    if (!day || typeof day !== "object") throw new Error(`Día ${dayKey} inválido`);
    const copy = structuredClone(day);

    if (copy.kind === "photo" || copy.kind === "video" || copy.kind === "audio") {
      if (!copy.media) throw new Error(`El día ${dayKey} no tiene archivo`);
      copy.media = await encryptMedia(copy.media, master);
      mediaCount += 1;
    } else if (copy.kind === "letter" && copy.pdf) {
      copy.pdf = await encryptMedia(copy.pdf, master);
      mediaCount += 1;
    } else if (copy.kind === "spotify") {
      if (!/^https:\/\/open\.spotify\.com\//.test(copy.url ?? "")) {
        throw new Error(`El día ${dayKey} tiene una URL de Spotify inválida`);
      }
      if (copy.cover) {
        copy.cover = await encryptMedia(copy.cover, master);
        mediaCount += 1;
      }
    } else if (copy.kind === "quiz" || copy.kind === "scratch") {
      if (copy.kind === "quiz") {
        if (!Array.isArray(copy.questions) || copy.questions.length === 0) {
          throw new Error(`El día ${dayKey} no tiene preguntas`);
        }
        for (const question of copy.questions) {
          if (
            typeof question.question !== "string" ||
            !Array.isArray(question.options) ||
            question.options.length < 2 ||
            !Number.isInteger(question.answer) ||
            question.answer < 0 ||
            question.answer >= question.options.length
          ) {
            throw new Error(`Pregunta inválida en el día ${dayKey}`);
          }
        }
      }
      if (!copy.prize?.title) {
        throw new Error(`El día ${dayKey} no tiene premio`);
      }
    } else if (copy.kind === "finale") {
      if (!copy.photo) throw new Error(`El día ${dayKey} no tiene foto`);
      if (!copy.text) throw new Error(`El día ${dayKey} no tiene carta`);
      copy.photo = await encryptMedia(copy.photo, master);
      mediaCount += 1;
    } else if (copy.kind === "coupon" || copy.kind === "letter") {
      // sin archivos
    } else {
      throw new Error(`Tipo desconocido en el día ${dayKey}: ${copy.kind}`);
    }

    outConfig.days[dayKey] = copy;
  }

  await fs.writeFile(
    path.join(outDir, "keyring.json"),
    JSON.stringify(keyring, null, 2),
  );
  await fs.writeFile(
    path.join(outDir, "data.enc"),
    await encryptJson(master, outConfig),
  );

  // Verificación: que ambas contraseñas abren la misma clave maestra.
  for (const [user, password] of Object.entries(users)) {
    const opened = await unlockMasterKey(keyring, user, password);
    const roundtrip = await decryptJson(
      opened,
      new Uint8Array(await fs.readFile(path.join(outDir, "data.enc"))),
    );
    if (!roundtrip.days) throw new Error(`Verificación fallida para ${user}`);
  }

  log(
    `listo: ${Object.keys(outConfig.days).length} días, ${mediaCount} archivos. ` +
      `Salida: public/secret/`,
  );
}

main().catch((error) => {
  console.error("\n[contenido] ERROR:", error.message, "\n");
  process.exit(1);
});
