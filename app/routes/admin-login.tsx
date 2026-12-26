import { Form, data, useNavigation } from "react-router";
import type { Route } from "./+types/admin-login";
import { Logo } from "../components/logo";
import { findAdminByLogin, startSession } from "../lib/auth.server";

export function meta() {
  return [
    { title: "Ingresar · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const admin = await findAdminByLogin(
    context.env.DB,
    String(form.get("email") ?? ""),
    String(form.get("password") ?? ""),
  );
  if (!admin) {
    return data(
      { error: "El correo o la contraseña no coinciden." },
      { status: 401 },
    );
  }
  return startSession(context.env, admin);
}

export default function AdminLogin({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  return (
    <main className="login">
      <Logo className="login-logo" />
      <h1>Panel de administración</h1>
      <Form method="post" className="login-form">
        {actionData?.error && (
          <p role="alert" className="form-error">
            {actionData.error}
          </p>
        )}
        <label>
          Correo
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Contraseña
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button className="button button-primary" disabled={busy}>
          {busy ? "Ingresando…" : "Ingresar"}
        </button>
      </Form>
    </main>
  );
}
