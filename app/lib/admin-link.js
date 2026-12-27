// En JavaScript y sin dependencias porque lo usan el Worker y
// scripts/enlace-admin.mjs, que corre en Node sin compilar.
import { toHex } from "./password.js";

const TOKEN_BYTES = 32;
export const LINK_HOURS = 24;
const MS_PER_HOUR = 60 * 60 * 1000;
// También impide comillas: el correo va dentro del SQL.
const EMAIL_PATTERN = /^[^\s@']+@[^\s@']+\.[^\s@']+$/;

/** @returns {string} */
export function newLinkToken() {
  return toHex(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));
}

/**
 * @param {string} token
 * @returns {Promise<string>}
 */
export async function hashLinkToken(token) {
  const bytes = new TextEncoder().encode(token);
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
}

/**
 * El SQL que crea la cuenta, si no existe, y le deja un solo enlace vigente.
 * Es texto y no una consulta con parámetros porque `wrangler d1 execute` no
 * los acepta. Solo entran un correo revisado, un hash y una fecha.
 *
 * @param {string} rawEmail
 * @param {string} token
 * @param {Date} now
 * @returns {Promise<string[]>}
 */
export async function adminLinkStatements(rawEmail, token, now) {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new Error("Ese correo no es válido.");
  const hash = await hashLinkToken(token);
  const expiresAt = new Date(now.getTime() + LINK_HOURS * MS_PER_HOUR);
  const adminId = `(SELECT id FROM admins WHERE email = '${email}')`;
  return [
    `INSERT INTO admins (email) VALUES ('${email}') ON CONFLICT (email) DO NOTHING`,
    `DELETE FROM admin_links WHERE admin_id = ${adminId}`,
    `INSERT INTO admin_links (admin_id, token_hash, expires_at)
     VALUES (${adminId}, '${hash}', '${expiresAt.toISOString()}')`,
  ];
}
