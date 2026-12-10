import { describe, expect, it } from "vitest";
import {
  createKeyring,
  decryptJson,
  encryptJson,
  exportKeyRaw,
  importMasterKey,
  toB64,
  unlockMasterKey,
} from "../src/lib/crypto";

const USERS = { alicia: "aliciateamo123", juan: "test123juan" };

describe("sobre de claves", () => {
  it("ambas contraseñas abren la misma clave maestra", async () => {
    const { master, keyring } = await createKeyring(USERS);
    const raw = await exportKeyRaw(master);

    const alicia = await unlockMasterKey(keyring, "alicia", USERS.alicia);
    const juan = await unlockMasterKey(keyring, "juan", USERS.juan);

    expect(toB64(await exportKeyRaw(alicia))).toBe(toB64(raw));
    expect(toB64(await exportKeyRaw(juan))).toBe(toB64(raw));
  });

  it("rechaza contraseñas incorrectas", async () => {
    const { keyring } = await createKeyring(USERS);
    await expect(
      unlockMasterKey(keyring, "alicia", "otra-cosa"),
    ).rejects.toThrow("Usuario o contraseña incorrectos");
    await expect(
      unlockMasterKey(keyring, "desconocido", USERS.alicia),
    ).rejects.toThrow("Usuario o contraseña incorrectos");
  });

  it("no deja rastro de las contraseñas ni del contenido", async () => {
    const { master, keyring } = await createKeyring(USERS);
    const ciphertext = await encryptJson(master, { secreto: "te amo" });
    const serialized = JSON.stringify(keyring) + toB64(ciphertext);

    expect(serialized).not.toContain(USERS.alicia);
    expect(serialized).not.toContain(USERS.juan);
    expect(serialized).not.toContain("te amo");
    expect(serialized).not.toContain("secreto");
  });

  it("descifra con la clave correcta y falla con otra", async () => {
    const { master, keyring } = await createKeyring(USERS);
    const data = await encryptJson(master, { dia: 9, texto: "mi amor" });

    const opened = await unlockMasterKey(keyring, "juan", USERS.juan);
    await expect(decryptJson(opened, data)).resolves.toEqual({
      dia: 9,
      texto: "mi amor",
    });

    const other = await createKeyring({ otra: "clave" });
    await expect(decryptJson(other.master, data)).rejects.toBeTruthy();
  });

  it("exporta e importa la clave maestra", async () => {
    const { master } = await createKeyring(USERS);
    const raw = await exportKeyRaw(master);
    const imported = await importMasterKey(raw);
    const data = await encryptJson(master, { ok: true });
    await expect(decryptJson(imported, data)).resolves.toEqual({ ok: true });
  });

  it("puede reutilizar la clave maestra entre builds", async () => {
    const first = await createKeyring(USERS);
    const raw = await exportKeyRaw(first.master);
    const second = await createKeyring(USERS, first.master);
    expect(toB64(await exportKeyRaw(second.master))).toBe(toB64(raw));
    const opened = await unlockMasterKey(second.keyring, "alicia", USERS.alicia);
    expect(toB64(await exportKeyRaw(opened))).toBe(toB64(raw));
  });

  it("cada build usa una sal distinta", async () => {
    const first = await createKeyring(USERS);
    const second = await createKeyring(USERS);
    expect(first.keyring.users.alicia.salt).not.toBe(
      second.keyring.users.alicia.salt,
    );
  });
});
