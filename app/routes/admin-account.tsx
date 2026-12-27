import { Form, data, useNavigation } from "react-router";
import type { Route } from "./+types/admin-account";
import { AdminShell } from "../components/admin-shell";
import { PasswordField } from "../components/password-field";
import { TOO_MANY_ATTEMPTS } from "../lib/account-messages";
import {
  type NewPasswordErrors,
  changePassword,
  newPasswordErrors,
} from "../lib/account.server";
import {
  hasTooManyAttempts,
  requireAdmin,
  sessionCookie,
} from "../lib/auth.server";
import { useFocusFirstError } from "../lib/use-focus-first-error";

export function meta() {
  return [
    { title: "Cambiar contraseña · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  return { email };
}

interface AccountResult {
  isChanged?: boolean;
  message?: string;
  errors?: NewPasswordErrors & { current?: string };
}

function problem(status: number, details: AccountResult) {
  return data(details, { status });
}

export async function action({ request, context }: Route.ActionArgs) {
  const admin = await requireAdmin(context.env, request);
  if (await hasTooManyAttempts(context.env, request)) {
    return problem(429, { message: TOO_MANY_ATTEMPTS });
  }
  const form = await request.formData();
  const next = String(form.get("password") ?? "");
  const errors = newPasswordErrors(next, String(form.get("repeated") ?? ""));
  if (Object.keys(errors).length > 0) return problem(400, { errors });

  const updated = await changePassword(context.env.DB, admin, {
    current: String(form.get("current") ?? ""),
    next,
  });
  if (!updated) {
    return problem(400, {
      errors: { current: "Esa no es tu contraseña actual." },
    });
  }
  // El cambio cerró todas las sesiones: esta sigue con una cookie nueva.
  const result: AccountResult = { isChanged: true };
  return data(result, {
    headers: { "Set-Cookie": await sessionCookie(context.env, updated) },
  });
}

function PasswordForm({ result }: { result: AccountResult | undefined }) {
  const isBusy = useNavigation().state !== "idle";
  const form = useFocusFirstError(result);
  return (
    <Form method="post" className="account-form" ref={form}>
      {result?.message && (
        <p role="alert" className="form-error">
          {result.message}
        </p>
      )}
      <PasswordField
        name="current"
        label="Contraseña actual"
        autoComplete="current-password"
        error={result?.errors?.current}
      />
      <PasswordField
        name="password"
        label="Contraseña nueva"
        autoComplete="new-password"
        error={result?.errors?.password}
      />
      <PasswordField
        name="repeated"
        label="Repite la contraseña"
        autoComplete="new-password"
        error={result?.errors?.repeated}
      />
      <button className="button button-primary" disabled={isBusy}>
        {isBusy ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </Form>
  );
}

export default function AdminAccount({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <AdminShell email={loaderData.email}>
      <h1>Cambiar contraseña</h1>
      <p className="admin-lead">
        Usa 12 caracteres o más. Al cambiarla se cierran tus otras sesiones.
      </p>
      {actionData?.isChanged ? (
        <p role="status" className="notice">
          Contraseña cambiada. Cerramos tus sesiones en otros dispositivos.
        </p>
      ) : null}
      {/* La llave vacía los campos cuando la contraseña ya cambió. */}
      <PasswordForm
        key={actionData?.isChanged ? "cambiada" : "formulario"}
        result={actionData}
      />
    </AdminShell>
  );
}
