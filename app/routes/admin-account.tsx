import { useEffect } from "react";
import { Form, data } from "react-router";
import type { Route } from "./+types/admin-account";
import { AdminShell } from "../components/admin-shell";
import { PasswordField } from "../components/password-field";
import { TooManyAttempts } from "../components/too-many-attempts";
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
import { MIN_PASSWORD_LENGTH } from "../lib/password.js";
import { useFocusFirstError } from "../lib/use-focus-first-error";
import { useIsSaving } from "../lib/use-is-saving";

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

type AccountResult =
  | { kind: "changed" }
  | { kind: "limited" }
  | { kind: "invalid"; errors: NewPasswordErrors & { current?: string } };

function respond(result: AccountResult, init: ResponseInit) {
  return data(result, init);
}

export async function action({ request, context }: Route.ActionArgs) {
  const admin = await requireAdmin(context.env, request);
  if (await hasTooManyAttempts(context.env, request)) {
    return respond({ kind: "limited" }, { status: 429 });
  }
  const form = await request.formData();
  const next = String(form.get("password") ?? "");
  const errors = newPasswordErrors(next, String(form.get("repeated") ?? ""));
  if (Object.keys(errors).length > 0) {
    return respond({ kind: "invalid", errors }, { status: 400 });
  }

  const updated = await changePassword(context.env.DB, admin, {
    current: String(form.get("current") ?? ""),
    next,
  });
  if (!updated) {
    const wrong = { current: "Esa no es tu contraseña actual." };
    return respond({ kind: "invalid", errors: wrong }, { status: 400 });
  }
  // El cambio cerró todas las sesiones: esta sigue con una cookie nueva.
  return respond(
    { kind: "changed" },
    { headers: { "Set-Cookie": await sessionCookie(context.env, updated) } },
  );
}

function PasswordForm({ result }: { result: AccountResult | undefined }) {
  const isBusy = useIsSaving();
  const form = useFocusFirstError(result);
  useEffect(() => {
    if (result?.kind === "changed") form.current?.reset();
  }, [form, result]);
  const errors = result?.kind === "invalid" ? result.errors : null;
  return (
    <Form method="post" className="account-form" ref={form}>
      {result?.kind === "limited" && <TooManyAttempts />}
      <PasswordField
        name="current"
        label="Contraseña actual"
        autoComplete="current-password"
        error={errors?.current}
      />
      <PasswordField
        name="password"
        label="Contraseña nueva"
        autoComplete="new-password"
        error={errors?.password}
      />
      <PasswordField
        name="repeated"
        label="Repite la contraseña"
        autoComplete="new-password"
        error={errors?.repeated}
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
        Usa {MIN_PASSWORD_LENGTH} caracteres o más. Al cambiarla se cierran tus
        otras sesiones.
      </p>
      {actionData?.kind === "changed" && (
        <p role="status" className="notice">
          Contraseña cambiada. Cerramos tus sesiones en otros dispositivos.
        </p>
      )}
      <PasswordForm result={actionData} />
    </AdminShell>
  );
}
