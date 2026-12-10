/**
 * Cifrado compartido entre el build (Node) y la app (navegador).
 *
 * Esquema:
 *  - Una clave maestra aleatoria (AES-GCM 256) cifra todo el contenido.
 *  - La clave maestra se "envuelve" con una clave derivada (PBKDF2-SHA256)
 *    de la contraseña de cada usuario. Cualquiera de los dos puede abrirla.
 *  - Ni las contraseñas ni la clave maestra en claro viajan al repositorio.
 */

const textEncoder = new TextEncoder();

export const KDF_ITERATIONS = 200_000;
export const USER_SALT_BYTES = 16;
export const IV_BYTES = 12;

const subtle = (): SubtleCrypto => globalThis.crypto.subtle;

export interface WrappedKey {
  iv: string;
  ct: string;
}

export interface KeyringUser {
  salt: string;
  iterations: number;
  wrapped: WrappedKey;
}

export interface Keyring {
  v: number;
  alg: string;
  kdf: string;
  users: Record<string, KeyringUser>;
}

export function randomBytes(length: number): Uint8Array {
  return globalThis.crypto.getRandomValues(new Uint8Array(length));
}

export function toB64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(
      null,
      Array.from(bytes.subarray(i, i + chunk)),
    );
  }
  return btoa(binary);
}

export function fromB64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Deriva una clave AES-GCM a partir de la contraseña y la sal del usuario. */
export async function deriveKek(
  password: string,
  saltB64: string,
  iterations = KDF_ITERATIONS,
): Promise<CryptoKey> {
  const baseKey = await subtle().importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return subtle().deriveKey(
    {
      name: "PBKDF2",
      salt: fromB64(saltB64) as unknown as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function generateMasterKey(): Promise<CryptoKey> {
  return subtle().generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
}

export async function exportKeyRaw(key: CryptoKey): Promise<Uint8Array> {
  return new Uint8Array(await subtle().exportKey("raw", key));
}

export async function importMasterKey(raw: Uint8Array): Promise<CryptoKey> {
  return subtle().importKey(
    "raw",
    raw as unknown as BufferSource,
    "AES-GCM",
    true,
    ["encrypt", "decrypt"],
  );
}

/** Devuelve iv || ciphertext. */
export async function encryptWithKey(
  key: CryptoKey,
  bytes: Uint8Array,
): Promise<Uint8Array> {
  const iv = randomBytes(IV_BYTES);
  const ciphertext = new Uint8Array(
    await subtle().encrypt(
      { name: "AES-GCM", iv: iv as unknown as BufferSource },
      key,
      bytes as unknown as BufferSource,
    ),
  );
  return concatBytes(iv, ciphertext);
}

/** Recibe iv || ciphertext. Lanza error si la clave no es la correcta. */
export async function decryptWithKey(
  key: CryptoKey,
  data: Uint8Array,
): Promise<Uint8Array> {
  const iv = data.subarray(0, IV_BYTES);
  const ciphertext = data.subarray(IV_BYTES);
  const plain = await subtle().decrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    key,
    ciphertext as unknown as BufferSource,
  );
  return new Uint8Array(plain);
}

export async function encryptJson(
  key: CryptoKey,
  value: unknown,
): Promise<Uint8Array> {
  return encryptWithKey(key, textEncoder.encode(JSON.stringify(value)));
}

export async function decryptJson<T = unknown>(
  key: CryptoKey,
  data: Uint8Array,
): Promise<T> {
  const plain = await decryptWithKey(key, data);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

export async function wrapKey(
  keyToWrap: CryptoKey,
  kek: CryptoKey,
): Promise<WrappedKey> {
  const raw = await exportKeyRaw(keyToWrap);
  const packed = await encryptWithKey(kek, raw);
  return {
    iv: toB64(packed.subarray(0, IV_BYTES)),
    ct: toB64(packed.subarray(IV_BYTES)),
  };
}

export async function unwrapKey(
  wrapped: WrappedKey,
  kek: CryptoKey,
): Promise<CryptoKey> {
  const packed = concatBytes(fromB64(wrapped.iv), fromB64(wrapped.ct));
  const raw = await decryptWithKey(kek, packed);
  return importMasterKey(raw);
}

/** Crea la clave maestra y la envuelve para cada usuario. */
export async function createKeyring(
  users: Record<string, string>,
  existingMaster?: CryptoKey,
): Promise<{ master: CryptoKey; keyring: Keyring }> {
  const master = existingMaster ?? (await generateMasterKey());
  const entries: Record<string, KeyringUser> = {};
  for (const [user, password] of Object.entries(users)) {
    const salt = toB64(randomBytes(USER_SALT_BYTES));
    const kek = await deriveKek(password, salt);
    entries[user] = {
      salt,
      iterations: KDF_ITERATIONS,
      wrapped: await wrapKey(master, kek),
    };
  }
  return {
    master,
    keyring: {
      v: 1,
      alg: "AES-GCM-256",
      kdf: "PBKDF2-SHA256",
      users: entries,
    },
  };
}

/** Abre la clave maestra con las credenciales de un usuario. */
export async function unlockMasterKey(
  keyring: Keyring,
  user: string,
  password: string,
): Promise<CryptoKey> {
  const entry = keyring?.users?.[user];
  if (!entry) throw new Error("Usuario o contraseña incorrectos");
  try {
    const kek = await deriveKek(
      password,
      entry.salt,
      entry.iterations ?? KDF_ITERATIONS,
    );
    return await unwrapKey(entry.wrapped, kek);
  } catch {
    throw new Error("Usuario o contraseña incorrectos");
  }
}
