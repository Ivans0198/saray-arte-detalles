// En JavaScript y sin dependencias porque lo usan el Worker y
// scripts/datos-e2e.mjs, que corre en Node sin compilar.

export const MIN_PASSWORD_LENGTH = 12;

// El máximo que acepta PBKDF2 en Cloudflare Workers.
const ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;

/** @param {Uint8Array} bytes */
export function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/** @param {string} hex */
function fromHex(hex) {
  return Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16));
}

/**
 * @param {string} password
 * @param {Uint8Array<ArrayBuffer>} salt
 * @param {number} iterations
 */
async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

/**
 * @param {string} password
 * @returns {Promise<string>} iteraciones:sal:hash
 */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, ITERATIONS);
  return `${ITERATIONS}:${toHex(salt)}:${toHex(hash)}`;
}

/**
 * @param {string} password
 * @param {string} stored
 */
export async function verifyPassword(password, stored) {
  const [iterations, salt, expected] = stored.split(":");
  if (!iterations || !salt || !expected) {
    throw new Error(
      "El hash guardado no tiene el formato iteraciones:sal:hash",
    );
  }
  const actual = await derive(password, fromHex(salt), Number(iterations));
  const wanted = fromHex(expected);
  // Recorre todos los bytes siempre, para no revelar por tiempo cuántos coinciden.
  let difference = actual.length ^ wanted.length;
  actual.forEach((byte, index) => {
    difference |= byte ^ (wanted[index] ?? 0);
  });
  return difference === 0;
}
