import { createCookieSessionStorage, redirect } from "react-router";
import { hashPassword, verifyPassword } from "./password.js";

export interface Admin {
  id: number;
  email: string;
  /** Sube con cada cambio de contraseña: una sesión con otra versión no vale. */
  sessionVersion: number;
}

const PANEL_PATH = "/admin";
const LOGIN_PATH = "/admin/ingresar";
const LOGOUT_PATH = "/admin/salir";
// Solo sirve para leer rutas relativas: no se visita.
const ANY_ORIGIN = "https://panel.invalid";
const ADMIN_COLUMNS = "id, email, session_version AS sessionVersion";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

export async function findAdminByLogin(
  db: D1Database,
  email: string,
  password: string,
): Promise<Admin | null> {
  const row = await db
    .prepare(
      `SELECT ${ADMIN_COLUMNS}, password_hash FROM admins WHERE email = ?`,
    )
    .bind(email.trim().toLowerCase())
    .first<Admin & { password_hash: string | null }>();
  if (!row?.password_hash) {
    // Un correo que no existe, o una cuenta sin activar, tarda lo mismo que
    // una cuenta activa: así no se sabe cuáles hay.
    await hashPassword(password);
    return null;
  }
  const matches = await verifyPassword(password, row.password_hash);
  if (!matches) return null;
  return {
    id: row.id,
    email: row.email,
    sessionVersion: row.sessionVersion,
  };
}

/** La cuenta de una sesión, si la contraseña no cambió desde que se abrió. */
export function findSessionAdmin(
  db: D1Database,
  { id, sessionVersion }: Pick<Admin, "id" | "sessionVersion">,
): Promise<Admin | null> {
  return db
    .prepare(
      `SELECT ${ADMIN_COLUMNS} FROM admins WHERE id = ? AND session_version = ?`,
    )
    .bind(id, sessionVersion)
    .first<Admin>();
}

/** Adónde volver después de ingresar: solo a una pantalla del panel. */
export function safeReturnPath(path: string | null): string {
  if (!path || !URL.canParse(path, ANY_ORIGIN)) return PANEL_PATH;
  const { origin, pathname, search } = new URL(path, ANY_ORIGIN);
  const isPanel =
    origin === ANY_ORIGIN &&
    (pathname === PANEL_PATH || pathname.startsWith(`${PANEL_PATH}/`));
  if (!isPanel || pathname === LOGIN_PATH || pathname === LOGOUT_PATH) {
    return PANEL_PATH;
  }
  return pathname + search;
}

async function isOverLimit(
  limiter: RateLimit,
  request: Request,
): Promise<boolean> {
  const { success } = await limiter.limit({
    key: request.headers.get("CF-Connecting-IP") ?? "local",
  });
  return !success;
}

/** Cuenta un intento de contraseña. Devuelve si esta IP ya hizo demasiados. */
export function hasTooManyAttempts(
  env: Env,
  request: Request,
): Promise<boolean> {
  return isOverLimit(env.LOGIN_LIMITER, request);
}

/** Cuenta un mensaje de contacto. Devuelve si esta IP ya envió demasiados. */
export function hasTooManyMessages(
  env: Env,
  request: Request,
): Promise<boolean> {
  return isOverLimit(env.MESSAGE_LIMITER, request);
}

function sessionStorage(env: Env) {
  if (!env.SESSION_SECRET) {
    throw new Error("Falta SESSION_SECRET: corre npm run db:local");
  }
  return createCookieSessionStorage<{
    adminId: number;
    sessionVersion: number;
  }>({
    cookie: {
      name: "saray_admin",
      httpOnly: true,
      maxAge: SESSION_SECONDS,
      // No "/admin": React Router pide los datos en /admin.data, fuera de ahí.
      path: "/",
      sameSite: "lax",
      secrets: [env.SESSION_SECRET],
      secure: import.meta.env.PROD,
    },
  });
}

/** La cookie de una sesión nueva. */
export async function sessionCookie(env: Env, admin: Admin): Promise<string> {
  const storage = sessionStorage(env);
  const session = await storage.getSession();
  session.set("adminId", admin.id);
  session.set("sessionVersion", admin.sessionVersion);
  return storage.commitSession(session);
}

export async function startSession(
  env: Env,
  admin: Admin,
  returnPath = PANEL_PATH,
): Promise<Response> {
  return redirect(returnPath, {
    headers: { "Set-Cookie": await sessionCookie(env, admin) },
  });
}

export async function endSession(
  env: Env,
  request: Request,
): Promise<Response> {
  const storage = sessionStorage(env);
  const session = await storage.getSession(request.headers.get("Cookie"));
  return redirect(LOGIN_PATH, {
    headers: { "Set-Cookie": await storage.destroySession(session) },
  });
}

/** Devuelve quién administra, o manda a iniciar sesión. */
export async function requireAdmin(env: Env, request: Request): Promise<Admin> {
  const session = await sessionStorage(env).getSession(
    request.headers.get("Cookie"),
  );
  const id = session.get("adminId");
  const sessionVersion = session.get("sessionVersion");
  const admin =
    id === undefined || sessionVersion === undefined
      ? null
      : await findSessionAdmin(env.DB, { id, sessionVersion });
  if (!admin) {
    const { pathname, search } = new URL(request.url);
    const query = new URLSearchParams({ volver: pathname + search });
    throw redirect(`${LOGIN_PATH}?${query}`);
  }
  return admin;
}
