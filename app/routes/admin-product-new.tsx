import { redirect } from "react-router";
import type { Route } from "./+types/admin-product-new";
import { AdminShell } from "../components/admin-shell";
import { ProductForm } from "../components/product-form";
import { requireAdmin } from "../lib/auth.server";
import { listCategories } from "../lib/categories.server";
import { checkProduct } from "../lib/product-check.server";
import { EMPTY_PRODUCT_INPUT, readProductInput } from "../lib/product-input";
import {
  type SavedPhoto,
  listPhotos,
  readPhotoChanges,
  saveWithPhotos,
} from "../lib/product-photos.server";
import { createProduct, findTopError } from "../lib/product-save.server";
import {
  loadWithDraft,
  reject,
  submitKeepingDraft,
} from "../lib/product-submit";

const NO_PHOTOS: SavedPhoto[] = [];
/** El lugar se liberó justo después de rechazarlo. */
const TRY_AGAIN = "Vuelve a guardar: ya hay lugar.";

export function meta() {
  return [
    { title: "Nuevo producto · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  return {
    email,
    categories: await listCategories(context.env.DB),
    submissionId: crypto.randomUUID(),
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

export async function action({ request, context }: Route.ActionArgs) {
  await requireAdmin(context.env, request);
  const form = await request.formData();
  const input = readProductInput(form);
  const { DB: db, FOTOS: bucket } = context.env;
  const checked = await checkProduct(db, input);
  if (!checked.ok) {
    return reject(400, { kind: "invalid", errors: checked.errors, input });
  }
  const changes = await readPhotoChanges(form);
  if (!changes.ok) {
    const errors = { photos: changes.error };
    return reject(400, { kind: "invalid", errors, input });
  }
  const submissionId = String(form.get("submissionId") || crypto.randomUUID());
  const current = await listPhotos(db, { submissionId });
  const isSaved = await saveWithPhotos(
    { db, bucket },
    { current, entries: changes.entries },
    (photos) => createProduct(db, { ...checked.values, photos }, submissionId),
  );
  if (!isSaved) {
    const isTop = (await findTopError(db, checked.values)) ?? TRY_AGAIN;
    return reject(400, { kind: "invalid", errors: { isTop }, input });
  }
  throw redirect("/admin");
}

export async function clientAction({
  request,
  serverAction,
}: Route.ClientActionArgs) {
  return submitKeepingDraft(request, () => serverAction());
}

export default function AdminProductNew({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { email, categories, submissionId, draft } = loaderData;
  return (
    <AdminShell email={email}>
      <ProductForm
        // El borrador llega cuando la página ya se pintó: los campos se rehacen.
        key={draft ? "borrador" : "vacío"}
        title="Nuevo producto"
        lead="Se guarda oculto: todavía no sale en la tienda."
        saveLabel="Guardar"
        saved={EMPTY_PRODUCT_INPUT}
        photos={NO_PHOTOS}
        categories={categories}
        receipt={{ name: "submissionId", value: submissionId }}
        draft={draft}
        problem={actionData}
      />
    </AdminShell>
  );
}
