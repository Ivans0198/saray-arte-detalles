import { Form, Link, data, useNavigation } from "react-router";
import type { Route } from "./+types/admin-activate";
import { AuthPage } from "../components/auth-page";
import { PasswordField } from "../components/password-field";
import { TOO_MANY_ATTEMPTS } from "../lib/account-messages";
import {
  type NewPasswordErrors,
  activateAccount,
  findActivation,
  newPasswordErrors,
} from "../lib/account.server";
import { hasTooManyAttempts, startSession } from "../lib/auth.server";
import { useFocusFirstError } from "../lib/use-focus-first-error";

export function meta() {
  return [
    { title: "Activar la cuenta · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

// La dirección lleva la clave del enlace: no debe quedar en otros sitios.
export function headers() {
  return { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const account = await findActivation(
    context.env.DB,
    params.token,
    new Date(),
  );
  return data({ email: account?.email }, { status: account ? 200 : 410 });
}

interface ActivationProblem {
  isExpired?: boolean;
  message?: string;
  errors?: NewPasswordErrors;
}

function problem(status: number, details: ActivationProblem) {
  return data(details, { status });
}

export async function action({ params, request, context }: Route.ActionArgs) {
  if (await hasTooManyAttempts(context.env, request)) {
    return problem(429, { message: TOO_MANY_ATTEMPTS });
  }
  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  const errors = newPasswordErrors(
    password,
    String(form.get("repeated") ?? ""),
  );
  if (Object.keys(errors).length > 0) return problem(400, { errors });

  const admin = await activateAccount(context.env.DB, {
    token: params.token,
    password,
    now: new Date(),
  });
  return admin
    ? startSession(context.env, admin)
    : problem(410, { isExpired: true });
}

function ExpiredLink() {
  return (
    <AuthPage title="Este enlace ya no sirve">
      <div className="login-form">
        <p>
          Cada enlace se usa una sola vez y vence a las 24 horas. Pide uno nuevo
          a quien te lo envió.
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
  const isBusy = useNavigation().state !== "idle";
  const form = useFocusFirstError(actionData);
  if (!loaderData.email || actionData?.isExpired) return <ExpiredLink />;

  return (
    <AuthPage title="Elige tu contraseña">
      <Form method="post" className="login-form" ref={form}>
        <p>
          Es para la cuenta <strong>{loaderData.email}</strong>. Usa 12
          caracteres o más.
        </p>
        {actionData?.message && (
          <p role="alert" className="form-error">
            {actionData.message}
          </p>
        )}
        <PasswordField
          name="password"
          label="Contraseña nueva"
          autoComplete="new-password"
          error={actionData?.errors?.password}
        />
        <PasswordField
          name="repeated"
          label="Repite la contraseña"
          autoComplete="new-password"
          error={actionData?.errors?.repeated}
        />
        <button className="button button-primary" disabled={isBusy}>
          {isBusy ? "Guardando…" : "Guardar y entrar"}
        </button>
      </Form>
    </AuthPage>
  );
}
