import { hashLinkToken } from "./admin-link.js";
import { type Admin, findAdminByLogin } from "./auth.server";
import { MIN_PASSWORD_LENGTH, hashPassword } from "./password.js";

export interface NewPasswordErrors {
  password?: string;
  repeated?: string;
}

/** Revisa la contraseña nueva. Sin errores devuelve un objeto vacío. */
export function newPasswordErrors(
  password: string,
  repeated: string,
): NewPasswordErrors {
  return {
    ...(password.length < MIN_PASSWORD_LENGTH && {
      password: `Usa ${MIN_PASSWORD_LENGTH} caracteres o más.`,
    }),
    ...(password !== repeated && {
      repeated: "Las dos contraseñas no coinciden.",
    }),
  };
}

const USABLE_LINK = "token_hash = ? AND used_at IS NULL AND expires_at > ?";

/** De quién es un enlace vigente, o null si venció, se usó o no existe. */
export async function findActivation(
  db: D1Database,
  token: string,
  now: Date,
): Promise<{ email: string } | null> {
  return db
    .prepare(
      `SELECT a.email FROM admin_links l JOIN admins a ON a.id = l.admin_id
       WHERE ${USABLE_LINK}`,
    )
    .bind(await hashLinkToken(token), now.toISOString())
    .first<{ email: string }>();
}

const SET_PASSWORD = `UPDATE admins
  SET password_hash = ?, session_version = session_version + 1`;
const RETURN_ADMIN = "RETURNING id, email, session_version AS sessionVersion";

/** Guarda la contraseña y gasta el enlace, o devuelve null si ya no sirve. */
export async function activateAccount(
  db: D1Database,
  { token, password, now }: { token: string; password: string; now: Date },
): Promise<Admin | null> {
  const link = [await hashLinkToken(token), now.toISOString()];
  const passwordHash = await hashPassword(password);
  // El lote es una transacción: dos envíos a la vez no usan el mismo enlace.
  const [updated] = await db.batch<Admin>([
    db
      .prepare(
        `${SET_PASSWORD}
         WHERE id = (SELECT admin_id FROM admin_links WHERE ${USABLE_LINK})
         ${RETURN_ADMIN}`,
      )
      .bind(passwordHash, ...link),
    db
      .prepare(`UPDATE admin_links SET used_at = ? WHERE ${USABLE_LINK}`)
      .bind(now.toISOString(), ...link),
  ]);
  return updated?.results[0] ?? null;
}

/** Cambia la contraseña, o devuelve null si la actual no es esa. */
export async function changePassword(
  db: D1Database,
  admin: Admin,
  { current, next }: { current: string; next: string },
): Promise<Admin | null> {
  if (!(await findAdminByLogin(db, admin.email, current))) return null;
  const [updated] = await db.batch<Admin>([
    // La versión evita pisar un cambio hecho a la vez en otro dispositivo.
    db
      .prepare(
        `${SET_PASSWORD} WHERE id = ? AND session_version = ? ${RETURN_ADMIN}`,
      )
      .bind(await hashPassword(next), admin.id, admin.sessionVersion),
    // Un enlace pendiente dejaría entrar a quien lo tenga.
    db.prepare("DELETE FROM admin_links WHERE admin_id = ?").bind(admin.id),
  ]);
  return updated?.results[0] ?? null;
}
