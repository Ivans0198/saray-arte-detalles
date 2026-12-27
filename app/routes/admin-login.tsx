import { Form, data, useNavigation } from "react-router";
import type { Route } from "./+types/admin-login";
import { AuthPage } from "../components/auth-page";
import { TOO_MANY_ATTEMPTS } from "../lib/account-messages";
import {
  findAdminByLogin,
  hasTooManyAttempts,
  safeReturnPath,
  startSession,
} from "../lib/auth.server";

export function meta() {
  return [
    { title: "Ingresar · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function action({ request, context }: Route.ActionArgs) {
  // Antes de revisar la clave: eso es lo caro, y lo que se quiere frenar.
  if (await hasTooManyAttempts(context.env, request)) {
    return data({ error: TOO_MANY_ATTEMPTS }, { status: 429 });
  }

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
  const returnPath = new URL(request.url).searchParams.get("volver");
  return startSession(context.env, admin, safeReturnPath(returnPath));
}

export default function AdminLogin({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  return (
    <AuthPage title="Panel de administración">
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
    </AuthPage>
  );
}
