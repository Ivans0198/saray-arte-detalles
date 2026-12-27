import { Form, Link, data } from "react-router";
import type { Route } from "./+types/admin-activate";
import { AuthPage } from "../components/auth-page";
import { PasswordField } from "../components/password-field";
import { TooManyAttempts } from "../components/too-many-attempts";
import {
  type NewPasswordErrors,
  activateAccount,
  findActivation,
  newPasswordErrors,
} from "../lib/account.server";
import { hasTooManyAttempts, startSession } from "../lib/auth.server";
import { LINK_HOURS } from "../lib/admin-link.js";
import { MIN_PASSWORD_LENGTH } from "../lib/password.js";
import { useFocusFirstError } from "../lib/use-focus-first-error";
import { useIsSaving } from "../lib/use-is-saving";

export function meta() {
  return [
    { title: "Activar la cuenta · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

// La dirección lleva la clave del enlace: no debe quedar en otros sitios.
// Con "no-referrer", el navegador ocultaría el origen del formulario y React
// Router lo rechazaría si se envía antes de que cargue el JavaScript.
export function headers() {
  return { "Cache-Control": "no-store", "Referrer-Policy": "same-origin" };
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const account = await findActivation(
    context.env.DB,
    params.token,
    new Date(),
  );
  return data({ email: account?.email }, { status: account ? 200 : 410 });
}

type ActivationProblem =
  | { kind: "limited" }
  | { kind: "invalid"; errors: NewPasswordErrors }
  | { kind: "expired" };

function problem(status: number, details: ActivationProblem) {
  return data(details, { status });
}

export async function action({ params, request, context }: Route.ActionArgs) {
  if (await hasTooManyAttempts(context.env, request)) {
    return problem(429, { kind: "limited" });
  }
  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  const errors = newPasswordErrors(
    password,
    String(form.get("repeated") ?? ""),
  );
  if (Object.keys(errors).length > 0)
    return problem(400, { kind: "invalid", errors });

  const admin = await activateAccount(context.env.DB, {
    token: params.token,
    password,
    now: new Date(),
  });
  return admin
    ? startSession(context.env, admin)
    : problem(410, { kind: "expired" });
}

function ExpiredLink() {
  return (
    <AuthPage title="Este enlace ya no sirve">
      <div className="login-form">
        <p>
          Cada enlace se usa una sola vez y vence a las {LINK_HOURS} horas. Pide
          uno nuevo a quien te lo envió.
        </p>
        <Link to="/admin/ingresar" className="button button-outline">
          Ingresar con mi contraseña
        </Link>
      </div>
    </AuthPage>
  );
}

export default function AdminActivate({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const isBusy = useIsSaving();
  const form = useFocusFirstError(actionData);
  if (!loaderData.email || actionData?.kind === "expired")
    return <ExpiredLink />;

  const errors = actionData?.kind === "invalid" ? actionData.errors : null;
  return (
    <AuthPage title="Elige tu contraseña">
      <Form method="post" className="login-form" ref={form}>
        <p>
          Es para la cuenta <strong>{loaderData.email}</strong>. Usa{" "}
          {MIN_PASSWORD_LENGTH} caracteres o más.
        </p>
        {actionData?.kind === "limited" && <TooManyAttempts />}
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
          {isBusy ? "Guardando…" : "Guardar y entrar"}
        </button>
      </Form>
    </AuthPage>
  );
}
