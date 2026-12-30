import "../styles/texts.css";
import { Form, type ShouldRevalidateFunctionArgs, data } from "react-router";
import type { Route } from "./+types/admin-texts";
import { AdminShell } from "../components/admin-shell";
import { FormField } from "../components/form-field";
import { RecoveredNotice, SaveNotice } from "../components/save-notice";
import { requireAdmin } from "../lib/auth.server";
import { loadWithDraft, sendKeepingDraft } from "../lib/product-submit";
import { UNAVAILABLE } from "../lib/send-or-fail";
import {
  STORE_TEXT_LIMITS,
  type StoreTextErrors,
  type StoreTexts,
  readStoreTexts,
  validateStoreTexts,
} from "../lib/store-text-rules";
import { getStoreTexts, saveStoreTexts } from "../lib/store-texts.server";
import { useFocusAfterSave } from "../lib/use-focus-after-save";
import { useIsSaving } from "../lib/use-is-saving";

interface TextField {
  name: keyof StoreTexts;
  label: string;
  /** Sin líneas, es un campo de una sola. */
  rows?: number;
  hint?: string;
}

const PARAGRAPHS = "Deja una línea en blanco para empezar otro párrafo.";
const SECTIONS: { title: string; fields: TextField[] }[] = [
  {
    title: "Bienvenida",
    fields: [
      { name: "welcomeTitle", label: "Título" },
      { name: "welcomeTagline", label: "Frase corta" },
      {
        name: "welcomeBody",
        label: "Texto de la bienvenida",
        rows: 7,
        hint: PARAGRAPHS,
      },
    ],
  },
  {
    title: "Nosotros",
    fields: [
      { name: "aboutTitle", label: "Título de «Nosotros»" },
      {
        name: "aboutBody",
        label: "Historia",
        rows: 12,
        hint: PARAGRAPHS,
      },
      { name: "aboutClosing", label: "Frase final", rows: 3 },
    ],
  },
  {
    title: "Envíos y cambios",
    fields: [
      {
        name: "shippingBody",
        label: "Texto de envíos y cambios (opcional)",
        rows: 8,
        hint: "Tiene su propia página, con un enlace al final de la tienda. Vacío, no se muestra.",
      },
    ],
  },
];

export function meta() {
  return [
    { title: "Portada y textos · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  return { email, saved: await getStoreTexts(context.env.DB), draft: null };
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

type TextsResult =
  | { kind: "saved" }
  | { kind: "invalid"; errors: StoreTextErrors; input: StoreTexts }
  | { kind: "failed" };

function answer(status: number, result: TextsResult) {
  return data(result, { status });
}

export async function action({ request, context }: Route.ActionArgs) {
  await requireAdmin(context.env, request);
  const input = readStoreTexts(await request.formData());
  const checked = validateStoreTexts(input);
  if (!checked.ok) {
    return answer(400, { kind: "invalid", errors: checked.errors, input });
  }
  await saveStoreTexts(context.env.DB, checked.texts);
  return answer(200, { kind: "saved" });
}

export async function clientAction({
  request,
  serverAction,
}: Route.ClientActionArgs) {
  return sendKeepingDraft<TextsResult>(request, () => serverAction(), {
    kind: "failed",
  });
}

function TextInput({
  field: { name, label, rows, hint },
  value,
  error,
}: {
  field: TextField;
  value: string;
  error: string | undefined;
}) {
  return (
    <FormField label={label} error={error} {...(hint && { hint })}>
      {(control) => {
        const shared = {
          ...control,
          name,
          autoComplete: "off",
          maxLength: STORE_TEXT_LIMITS[name],
          defaultValue: value,
        };
        return rows ? (
          <textarea {...shared} rows={rows} />
        ) : (
          <input {...shared} type="text" />
        );
      }}
    </FormField>
  );
}

function TextsForm({
  values,
  errors,
  outcome,
  onSubmit,
}: {
  values: StoreTexts;
  errors: StoreTextErrors;
  outcome: TextsResult["kind"] | undefined;
  onSubmit: () => void;
}) {
  const isSaving = useIsSaving();
  return (
    <Form method="post" className="texts-form" noValidate onSubmit={onSubmit}>
      {SECTIONS.map(({ title, fields }) => (
        <section key={title} className="texts-card">
          <h2>{title}</h2>
          {fields.map((field) => (
            <TextInput
              key={field.name}
              field={field}
              value={values[field.name]}
              error={errors[field.name]}
            />
          ))}
        </section>
      ))}
      <SaveNotice outcome={outcome} savedText="Guardamos los textos." />
      <button className="button button-primary" disabled={isSaving}>
        {isSaving ? "Guardando…" : "Guardar"}
      </button>
    </Form>
  );
}

export default function AdminTexts({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { email, saved, draft } = loaderData;
  const focusAfterSave = useFocusAfterSave();
  const isInvalid = actionData?.kind === "invalid";
  const typed = isInvalid ? actionData.input : draft;
  return (
    <AdminShell email={email}>
      <h1>Portada y textos</h1>
      <p className="admin-lead">Lo que se lee en la tienda.</p>
      {!actionData && <RecoveredNotice isRecovered={draft !== null} />}
      <TextsForm
        // El borrador llega cuando la página ya se pintó: los campos se rehacen.
        key={draft ? "borrador" : "guardado"}
        values={{ ...saved, ...typed }}
        errors={isInvalid ? actionData.errors : {}}
        outcome={actionData?.kind}
        // El botón se desactiva al guardar, y con eso pierde el foco.
        onSubmit={() =>
          focusAfterSave(
            ".texts-form [aria-invalid=true]",
            ".texts-form > .button",
          )
        }
      />
    </AdminShell>
  );
}
