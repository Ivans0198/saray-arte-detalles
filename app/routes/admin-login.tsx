import { Form, data, useNavigation } from "react-router";
import type { Route } from "./+types/admin-login";
import { AuthPage } from "../components/auth-page";
import { TooManyAttempts } from "../components/too-many-attempts";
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

type LoginProblem = "limited" | "mismatch";

function reject(status: number, problem: LoginProblem) {
  return data({ problem }, { status });
}

export async function action({ request, context }: Route.ActionArgs) {
  // Antes de revisar la clave: eso es lo caro, y lo que se quiere frenar.
  if (await hasTooManyAttempts(context.env, request)) {
    return reject(429, "limited");
  }

  const form = await request.formData();
  const admin = await findAdminByLogin(
    context.env.DB,
    String(form.get("email") ?? ""),
    String(form.get("password") ?? ""),
  );
  if (!admin) {
    return reject(401, "mismatch");
  }
  const returnPath = new URL(request.url).searchParams.get("volver");
  return startSession(context.env, admin, safeReturnPath(returnPath));
}

export default function AdminLogin({ actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  return (
    <AuthPage title="Panel de administración">
      <Form method="post" className="login-form">
        {actionData?.problem === "limited" && <TooManyAttempts />}
        {actionData?.problem === "mismatch" && (
          <p role="alert" className="form-error">
            El correo o la contraseña no coinciden.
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
