import "../styles/categories.css";
import { type SyntheticEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Form,
  type ShouldRevalidateFunctionArgs,
  data,
  useSubmit,
} from "react-router";
import type { Route } from "./+types/admin-categories";
import { AdminShell } from "../components/admin-shell";
import {
  CategoryRow,
  DeleteCategory,
  countText,
} from "../components/category-row";
import { FormField } from "../components/form-field";
import { requireAdmin } from "../lib/auth.server";
import {
  type CategoryWithCount,
  createCategory,
  deleteCategory,
  listCategoriesWithCounts,
  moveCategory,
  renameCategory,
} from "../lib/categories.server";
import { readCategoryName } from "../lib/category-rules";
import { UNAVAILABLE, sendOrFail } from "../lib/send-or-fail";
import { useFocusAfterSave } from "../lib/use-focus-after-save";
import { useIsSaving } from "../lib/use-is-saving";

export function meta() {
  return [
    { title: "Categorías · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  return { email, categories: await listCategoriesWithCounts(context.env.DB) };
}

/**
 * También si se rechaza: la lista pudo cambiar en otro dispositivo. Sin
 * conexión no, porque pedirla fallaría y se perdería la pantalla.
 */
export function shouldRevalidate({
  actionStatus,
}: ShouldRevalidateFunctionArgs): boolean {
  return actionStatus !== UNAVAILABLE;
}

type CategoryResult =
  | { kind: "created" | "renamed" | "moved" | "deleted"; text: string }
  /** Sin id, es el nombre de la nueva. */
  | { kind: "invalid"; id: number | null; typed: string; error: string }
  | { kind: "problem"; text: string };

const REPEATED = "Ya hay una categoría con ese nombre.";
const GONE = "Esa categoría ya no existe: se eliminó en otro dispositivo.";
const FAILED =
  "Puede que no se haya guardado. Revisa tu conexión y prueba de nuevo.";

function answer(status: number, result: CategoryResult) {
  return data(result, { status });
}

async function saveName(db: D1Database, form: FormData, id: number | null) {
  const typed = String(form.get("name") ?? "");
  const read = readCategoryName(typed);
  if (!read.ok) {
    return answer(400, { kind: "invalid", id, typed, error: read.error });
  }
  const { name } = read;
  const change =
    id === null
      ? await createCategory(db, name)
      : await renameCategory(db, { id, name });
  if (change === "missing") return answer(404, { kind: "problem", text: GONE });
  if (change === "repeated") {
    return answer(400, { kind: "invalid", id, typed, error: REPEATED });
  }
  return id === null
    ? answer(200, { kind: "created", text: `Se agregó «${name}».` })
    : answer(200, { kind: "renamed", text: `Ahora se llama «${name}».` });
}

async function move(db: D1Database, form: FormData, id: number) {
  const place = Number(form.get("place"));
  if (!Number.isInteger(place) || place < 0) throw data(null, { status: 400 });
  return (await moveCategory(db, { id, place })) === "missing"
    ? answer(404, { kind: "problem", text: GONE })
    : answer(200, {
        kind: "moved",
        text: `Ahora está en el puesto ${place + 1}.`,
      });
}

async function remove(db: D1Database, id: number) {
  const productCount = await deleteCategory(db, id);
  if (productCount === 0) {
    return answer(200, { kind: "deleted", text: "Se eliminó la categoría." });
  }
  const move = productCount === 1 ? "Muévelo" : "Muévelos";
  const text = `No se eliminó: tiene ${countText(productCount)}. ${move} antes a otra categoría.`;
  return answer(409, { kind: "problem", text });
}

export async function action({ request, context }: Route.ActionArgs) {
  await requireAdmin(context.env, request);
  const db = context.env.DB;
  const form = await request.formData();
  const intent = form.get("intent");
  if (intent === "create") return saveName(db, form, null);
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) throw data(null, { status: 400 });
  if (intent === "rename") return saveName(db, form, id);
  if (intent === "move") return move(db, form, id);
  if (intent === "delete") return remove(db, id);
  throw data(null, { status: 400 });
}

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  return sendOrFail<CategoryResult>(() => serverAction(), {
    kind: "problem",
    text: FAILED,
  });
}

function NewCategory({ result }: { result: CategoryResult | undefined }) {
  const form = useRef<HTMLFormElement>(null);
  const invalid =
    result?.kind === "invalid" && result.id === null ? result : null;
  useEffect(() => {
    if (result?.kind === "created") form.current?.reset();
  }, [result]);
  return (
    <Form ref={form} method="post" className="category-new" noValidate>
      <input type="hidden" name="intent" value="create" />
      <FormField label="Nueva categoría" error={invalid?.error}>
        {(control) => (
          <input
            {...control}
            name="name"
            defaultValue={invalid?.typed ?? ""}
            placeholder="Por ejemplo, Llaveros"
            autoComplete="off"
          />
        )}
      </FormField>
      <button className="button button-primary">Agregar</button>
    </Form>
  );
}

/** Lo último que pasó. Mover ya se ve en la lista: solo se lee en voz alta. */
function Notice({
  result,
  isSaving,
}: {
  result: CategoryResult | undefined;
  isSaving: boolean;
}) {
  if (result?.kind === "problem" && !isSaving) {
    return (
      <p role="alert" className="form-error category-notice">
        {result.text}
      </p>
    );
  }
  const isDone = result?.kind !== "problem" && result?.kind !== "invalid";
  const text = result && isDone ? result.text : "";
  const isQuiet = text === "" || result?.kind === "moved";
  return (
    <p
      role="status"
      className={isQuiet ? "visually-hidden" : "notice category-notice"}
    >
      {text}
    </p>
  );
}

/** La fila cuyo nombre se cambia, hasta que se guarda o se cancela. */
function useRenaming(result: CategoryResult | undefined) {
  const [opened, setOpened] = useState<{
    id: number;
    after: CategoryResult | undefined;
  } | null>(null);
  // Guardado, se cierra ya: si no, la respuesta siguiente lo abriría otra vez.
  if (opened && opened.after !== result && result?.kind === "renamed") {
    setOpened(null);
  }
  function renameOf(id: number) {
    if (opened?.id !== id) return null;
    if (opened.after === result) return {};
    if (result?.kind === "invalid" && result.id === id) return result;
    // Con cualquier otra respuesta sigue abierta: lo escrito no se pierde.
    return {};
  }
  return {
    renameOf,
    open: (id: number) => setOpened({ id, after: result }),
    close: () => setOpened(null),
  };
}

const rowSelector = (id: string) => `[data-category="${id}"]`;
const buttonSelector = (id: string, action: string) =>
  `${rowSelector(id)} [data-action="${action}"]`;

/** Dónde sigue el foco después de cada envío, en orden de preferencia. */
function focusTargets(form: FormData, action: string | undefined): string[] {
  const id = String(form.get("id"));
  const button = (name: string) => buttonSelector(id, name);
  switch (form.get("intent")) {
    case "move":
      return action === "up"
        ? [button("up"), button("down")]
        : [button("down"), button("up")];
    case "rename":
      return [`${rowSelector(id)} input[name="name"]`, button("rename"), "h1"];
    case "delete":
      return [button("delete"), "h1"];
    default:
      return ['.category-new input[name="name"]'];
  }
}

export default function AdminCategories({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { email, categories } = loaderData;
  const isSaving = useIsSaving();
  const submit = useSubmit();
  const { renameOf, open, close } = useRenaming(actionData);
  const focusAfterSave = useFocusAfterSave();
  const [deleting, setDeleting] = useState<CategoryWithCount | null>(null);

  function beforeSubmit(event: SyntheticEvent<HTMLElement, SubmitEvent>) {
    const { submitter } = event.nativeEvent;
    const form = new FormData(event.target as HTMLFormElement);
    focusAfterSave(...focusTargets(form, submitter?.dataset.action));
  }

  function cancelRename(id: number) {
    // El botón que la abrió vuelve a existir después de cerrarla.
    flushSync(close);
    document
      .querySelector<HTMLElement>(buttonSelector(String(id), "rename"))
      ?.focus();
  }

  function confirmDelete({ id }: CategoryWithCount) {
    if (isSaving) return;
    const form = new FormData();
    form.set("intent", "delete");
    form.set("id", String(id));
    focusAfterSave(...focusTargets(form, undefined));
    void submit(form, { method: "post" });
  }

  return (
    <AdminShell email={email}>
      <h1 tabIndex={-1}>Categorías</h1>
      <p className="admin-lead">
        Cada producto va en una. En las listas del panel salen en este orden.
      </p>
      <Notice result={actionData} isSaving={isSaving} />
      <p role="status" className="visually-hidden">
        {isSaving && "Guardando…"}
      </p>
      <fieldset
        className="categories"
        disabled={isSaving}
        onSubmitCapture={beforeSubmit}
      >
        <NewCategory result={actionData} />
        {categories.length === 0 ? (
          <p className="empty">
            Todavía no hay categorías. Agrega la primera para poder crear
            productos.
          </p>
        ) : (
          <ul className="category-list" aria-label="Categorías">
            {categories.map((category, place) => (
              <CategoryRow
                key={category.id}
                category={category}
                place={place}
                isLast={place === categories.length - 1}
                rename={renameOf(category.id)}
                onRename={() => open(category.id)}
                onCancelRename={() => cancelRename(category.id)}
                onDelete={() => setDeleting(category)}
              />
            ))}
          </ul>
        )}
      </fieldset>
      {deleting && (
        <DeleteCategory
          category={deleting}
          onConfirm={() => confirmDelete(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </AdminShell>
  );
}
