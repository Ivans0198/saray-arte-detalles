import { createCookieSessionStorage, redirect } from "react-router";
import { hashPassword, verifyPassword } from "./password.js";

export interface Admin {
  id: number;
  email: string;
}

const LOGIN_PATH = "/admin/ingresar";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

export async function findAdminByLogin(
  db: D1Database,
  email: string,
  password: string,
): Promise<Admin | null> {
  const row = await db
    .prepare("SELECT id, email, password_hash FROM admins WHERE email = ?")
    .bind(email.trim().toLowerCase())
    .first<Admin & { password_hash: string | null }>();
  if (!row?.password_hash) {
    // Un correo que no existe, o una cuenta sin activar, tarda lo mismo que
    // una cuenta activa: así no se sabe cuáles hay.
    await hashPassword(password);
    return null;
  }
  const matches = await verifyPassword(password, row.password_hash);
  return matches ? { id: row.id, email: row.email } : null;
}

function sessionStorage(env: Env) {
  if (!env.SESSION_SECRET) {
    throw new Error("Falta SESSION_SECRET: corre npm run db:local");
  }
  return createCookieSessionStorage<{ adminId: number }>({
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

export async function startSession(env: Env, admin: Admin): Promise<Response> {
  const storage = sessionStorage(env);
  const session = await storage.getSession();
  session.set("adminId", admin.id);
  return redirect("/admin", {
    headers: { "Set-Cookie": await storage.commitSession(session) },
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
  const adminId = session.get("adminId");
  const admin =
    adminId === undefined
      ? null
      : await env.DB.prepare("SELECT id, email FROM admins WHERE id = ?")
          .bind(adminId)
          .first<Admin>();
  if (!admin) throw redirect(LOGIN_PATH);
  return admin;
}
