import {
  Link,
  type ShouldRevalidateFunctionArgs,
  data,
  isRouteErrorResponse,
  redirect,
} from "react-router";
import type { Route } from "./+types/admin-product-edit";
import { AdminShell } from "../components/admin-shell";
import { AuthPage } from "../components/auth-page";
import {
  DeleteProduct,
  DeleteQuestion,
  type ProductHidden,
  useProductDeletion,
} from "../components/delete-product";
import { ProductForm } from "../components/product-form";
import { requireAdmin } from "../lib/auth.server";
import { listCategories } from "../lib/categories.server";
import { checkProduct } from "../lib/product-check.server";
import {
  type PhotoEntry,
  type SavedPhoto,
  findMissingPhotos,
  listPhotos,
  readPhotoChanges,
  saveWithPhotos,
} from "../lib/product-photos.server";
import { deleteProduct } from "../lib/product-delete.server";
import { setVisibility } from "../lib/product-list.server";
import { readProductInput, toProductInput } from "../lib/product-input";
import type { ProductErrors, ProductValues } from "../lib/product-rules";
import {
  type EditableProduct,
  findProductToEdit,
  findTopError,
  updateProduct,
} from "../lib/product-save.server";
import {
  loadWithDraft,
  reject,
  submitKeepingDraft,
} from "../lib/product-submit";
import { sendOrFail } from "../lib/send-or-fail";

const LAST_PHOTO =
  "Este producto se ve en la tienda: deja al menos una foto, u ocúltalo primero.";

export function meta() {
  return [
    { title: "Editar producto · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

async function requireProduct(
  db: D1Database,
  id: string,
): Promise<EditableProduct> {
  const product = /^\d+$/.test(id)
    ? await findProductToEdit(db, Number(id))
    : null;
  if (!product) throw data(null, { status: 404 });
  return product;
}

/** Por qué no se pueden guardar esas fotos, o null si se puede. */
function findPhotosError(
  entries: PhotoEntry[] | null,
  current: SavedPhoto[],
  { isVisible }: EditableProduct,
): string | null {
  const [missing] = findMissingPhotos(entries, current);
  if (missing !== undefined) {
    return `La foto ${missing} se quitó en otro dispositivo. Quítala también aquí y vuelve a guardar.`;
  }
  return isVisible && entries?.length === 0 ? LAST_PHOTO : null;
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  const product = await requireProduct(context.env.DB, params.id);
  return {
    email,
    categories: await listCategories(context.env.DB),
    photos: await listPhotos(context.env.DB, product),
    version: product.version,
    product: { name: product.name, isVisible: product.isVisible },
    saved: toProductInput(product),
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

/**
 * Ocultar no vuelve a pedir el producto: llegaría la versión nueva y guardar
 * taparía un cambio de otro dispositivo, o se perdería un borrador recuperado.
 */
export function shouldRevalidate({
  formData,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs): boolean {
  return formData?.get("intent") === "hide" ? false : defaultShouldRevalidate;
}

type SaveResult = "saved" | "stale" | { errors: ProductErrors };

async function saveProduct(
  { DB: db, FOTOS: bucket }: Env,
  product: EditableProduct,
  { form, values }: { form: FormData; values: ProductValues },
): Promise<SaveResult> {
  const { id } = product;
  // «Reemplazar» manda la versión que ya se le avisó, no la que leyó al abrir.
  const version = Number(form.get("replaceVersion") ?? form.get("version"));
  const changes = await readPhotoChanges(form);
  if (!changes.ok) return { errors: { photos: changes.error } };
  const { entries } = changes;
  const current = await listPhotos(db, { id });
  const photosError = findPhotosError(entries, current, product);
  if (photosError !== null) {
    // Con otra versión, primero se avisa que el producto cambió.
    return version === product.version
      ? { errors: { photos: photosError } }
      : "stale";
  }
  const isSaved = await saveWithPhotos(
    { db, bucket },
    { current, entries },
    (photos) => updateProduct(db, { id, version }, { ...values, photos }),
  );
  if (isSaved) return "saved";
  const topError = await findTopError(db, values, id);
  return version === product.version && topError !== null
    ? { errors: { isTop: topError } }
    : "stale";
}

async function removeProduct(
  { DB: db, FOTOS: bucket }: Env,
  { id }: EditableProduct,
): Promise<never> {
  const existed = await deleteProduct({ db, bucket }, id);
  throw existed ? redirect("/admin") : data(null, { status: 404 });
}

async function hideProduct(
  db: D1Database,
  { id }: EditableProduct,
): Promise<ProductHidden> {
  const change = await setVisibility(db, id, false);
  if (change === "missing") throw data(null, { status: 404 });
  return { kind: "hidden" };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  await requireAdmin(context.env, request);
  const db = context.env.DB;
  const product = await requireProduct(db, params.id);
  const form = await request.formData();
  const intent = form.get("intent");
  if (intent === "delete") return removeProduct(context.env, product);
  if (intent === "hide") return hideProduct(db, product);
  const input = readProductInput(form);
  const checked = await checkProduct(db, input);
  if (!checked.ok) {
    return reject(400, { kind: "invalid", errors: checked.errors, input });
  }
  const { values } = checked;
  const result = await saveProduct(context.env, product, { form, values });
  if (result === "saved") throw redirect("/admin");
  if (result === "stale") {
    const { version } = await requireProduct(db, params.id);
    return reject(409, { kind: "stale", version, input });
  }
  return reject(400, { kind: "invalid", errors: result.errors, input });
}

export async function clientAction({
  request,
  serverAction,
}: Route.ClientActionArgs) {
  const form = await request.clone().formData();
  // Al eliminar u ocultar no se envía lo escrito: no hay borrador que guardar.
  return form.has("intent")
    ? sendOrFail(() => serverAction(), { kind: "failed" })
    : submitKeepingDraft(request, () => serverAction());
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // Lo demás lo explica la pantalla de error general.
  if (!isRouteErrorResponse(error) || error.status !== 404) throw error;
  return (
    <AuthPage title="Este producto ya no existe">
      <p>Puede que se haya eliminado en otro dispositivo.</p>
      <Link to="/admin" className="button button-primary">
        Volver a los productos
      </Link>
    </AuthPage>
  );
}

export default function AdminProductEdit({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { email, categories, photos, version, saved, draft } = loaderData;
  const deletion = useProductDeletion(loaderData.product);
  return (
    <AdminShell email={email}>
      <ProductForm
        // El borrador llega cuando la página ya se pintó: los campos se rehacen.
        key={draft ? "borrador" : "guardado"}
        title="Editar producto"
        saveLabel="Guardar cambios"
        saved={saved}
        photos={photos}
        categories={categories}
        receipt={{ name: "version", value: String(version) }}
        draft={draft}
        problem={actionData?.kind === "hidden" ? undefined : actionData}
        aside={<DeleteProduct {...deletion} />}
      />
      {/* Fuera del formulario: la pregunta tiene el suyo. */}
      {deletion.isAsking && <DeleteQuestion {...deletion} />}
    </AdminShell>
  );
}
