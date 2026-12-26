import { hashPassword } from "../app/lib/password.js";
import { d1 } from "./base-local.mjs";

const EMAIL_PATTERN = /^[^\s@']+@[^\s@']+\.[^\s@']+$/;
const MIN_PASSWORD_LENGTH = 12;

/** Crea la administradora, o le cambia la contraseña si ya existe. */
export async function saveAdmin(rawEmail, password) {
  const email = rawEmail.trim().toLowerCase();
  // El patrón también impide comillas: el correo va dentro del SQL.
  if (!EMAIL_PATTERN.test(email)) throw new Error("Ese correo no es válido.");
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `La contraseña necesita al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    );
  }
  const hash = await hashPassword(password);
  d1(
    "execute",
    "saray",
    "--command",
    `INSERT INTO admins (email, password_hash) VALUES ('${email}', '${hash}')
     ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash`,
  );
  return email;
}
