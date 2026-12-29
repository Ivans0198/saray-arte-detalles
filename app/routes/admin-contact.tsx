import "../styles/contact.css";
import { Form, type ShouldRevalidateFunctionArgs, data } from "react-router";
import type { Route } from "./+types/admin-contact";
import { AdminShell } from "../components/admin-shell";
import { FormField } from "../components/form-field";
import { requireAdmin } from "../lib/auth.server";
import {
  type ContactErrors,
  type ContactInput,
  contactInput,
  readContactInput,
  validateContact,
} from "../lib/contact-rules";
import { getContact, saveContact } from "../lib/contact.server";
import { loadWithDraft, sendKeepingDraft } from "../lib/product-submit";
import { UNAVAILABLE } from "../lib/send-or-fail";
import { useFocusAfterSave } from "../lib/use-focus-after-save";
import { useIsSaving } from "../lib/use-is-saving";

export function meta() {
  return [
    { title: "Contacto · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  return {
    email,
    saved: contactInput(await getContact(context.env.DB)),
    draft: null,
  };
}

export async function clientLoader({
  request,
  serverLoader,
}: Route.ClientLoaderArgs) {
  return loadWithDraft(request, () => serverLoader());
}
clientLoader.hydrate = true as const;

/** Sin conexión no: pedir los datos fallaría y se perdería la pantalla. */
export function shouldRevalidate({
  actionStatus,
}: ShouldRevalidateFunctionArgs): boolean {
  return actionStatus !== UNAVAILABLE;
}

type ContactResult =
  | { kind: "saved" }
  | { kind: "invalid"; errors: ContactErrors; input: ContactInput }
  | { kind: "failed" };

function answer(status: number, result: ContactResult) {
  return data(result, { status });
}

export async function action({ request, context }: Route.ActionArgs) {
  await requireAdmin(context.env, request);
  const input = readContactInput(await request.formData());
  const checked = validateContact(input);
  if (!checked.ok) {
    return answer(400, { kind: "invalid", errors: checked.errors, input });
  }
  await saveContact(context.env.DB, checked.contact);
  return answer(200, { kind: "saved" });
}

export async function clientAction({
  request,
  serverAction,
}: Route.ClientActionArgs) {
  return sendKeepingDraft<ContactResult>(request, () => serverAction(), {
    kind: "failed",
  });
}

function ContactForm({
  values,
  result,
  onSubmit,
}: {
  values: ContactInput;
  result: ContactResult | undefined;
  onSubmit: () => void;
}) {
  const isSaving = useIsSaving();
  const errors = result?.kind === "invalid" ? result.errors : null;
  return (
    <Form method="post" className="account-form" noValidate onSubmit={onSubmit}>
      <FormField
        label="WhatsApp"
        hint="Aquí llegan los pedidos. Por ejemplo, 300 123 4567."
        error={errors?.whatsapp}
      >
        {(control) => (
          <input
            {...control}
            name="whatsapp"
            type="tel"
            autoComplete="off"
            defaultValue={values.whatsapp}
          />
        )}
      </FormField>
      <FormField
        label="Instagram"
        hint="Tu usuario o el enlace de tu perfil."
        error={errors?.instagram}
      >
        {(control) => (
          <input
            {...control}
            name="instagram"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={values.instagram}
          />
        )}
      </FormField>
      <FormField label="Correo" error={errors?.email}>
        {(control) => (
          <input
            {...control}
            name="email"
            type="email"
            autoComplete="off"
            defaultValue={values.email}
          />
        )}
      </FormField>
      <button className="button button-primary" disabled={isSaving}>
        {isSaving ? "Guardando…" : "Guardar"}
      </button>
    </Form>
  );
}

function Notice({
  result,
  isRecovered,
}: {
  result: ContactResult | undefined;
  isRecovered: boolean;
}) {
  const isSaving = useIsSaving();
  if (isSaving) return null;
  if (result?.kind === "failed") {
    return (
      <p role="alert" className="form-error contact-notice">
        Puede que no se haya guardado. Revisa tu conexión y vuelve a guardar.
      </p>
    );
  }
  const recovered = "Recuperamos lo que habías escrito. Revísalo y guarda.";
  const text =
    result?.kind === "saved"
      ? "Guardamos el contacto."
      : isRecovered && !result && recovered;
  return (
    text && (
      <p role="status" className="notice">
        {text}
      </p>
    )
  );
}

export default function AdminContact({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { email, saved, draft } = loaderData;
  const focusAfterSave = useFocusAfterSave();
  const typed = actionData?.kind === "invalid" ? actionData.input : draft;
  return (
    <AdminShell email={email}>
      <h1>Contacto</h1>
      <p className="admin-lead">
        Lo que dejes vacío no se muestra en la tienda.
      </p>
      <Notice result={actionData} isRecovered={draft !== null} />
      <ContactForm
        // El borrador llega cuando la página ya se pintó: los campos se rehacen.
        key={draft ? "borrador" : "guardado"}
        values={{ ...saved, ...typed }}
        result={actionData}
        // El botón se desactiva al guardar, y con eso pierde el foco.
        onSubmit={() =>
          focusAfterSave(
            ".account-form [aria-invalid=true]",
            ".account-form .button",
          )
        }
      />
    </AdminShell>
  );
}
