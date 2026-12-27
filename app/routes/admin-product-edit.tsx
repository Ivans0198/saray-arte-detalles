import { Link, data, isRouteErrorResponse, redirect } from "react-router";
import type { Route } from "./+types/admin-product-edit";
import { AdminShell } from "../components/admin-shell";
import { AuthPage } from "../components/auth-page";
import { ProductForm } from "../components/product-form";
import { requireAdmin } from "../lib/auth.server";
import { listCategories } from "../lib/categories.server";
import { checkProduct } from "../lib/product-check.server";
import { readProductInput, toProductInput } from "../lib/product-input";
import {
  type EditableProduct,
  findProductToEdit,
  updateProduct,
} from "../lib/product-save.server";
import {
  loadWithDraft,
  reject,
  submitKeepingDraft,
} from "../lib/product-submit";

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

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  const product = await requireProduct(context.env.DB, params.id);
  return {
    email,
    categories: await listCategories(context.env.DB),
    photo: product.photo,
    version: product.version,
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

export async function action({ request, params, context }: Route.ActionArgs) {
  await requireAdmin(context.env, request);
  const db = context.env.DB;
  const { id } = await requireProduct(db, params.id);
  const form = await request.formData();
  const input = readProductInput(form);
  const checked = await checkProduct(db, input);
  if (!checked.ok) {
    return reject(400, { kind: "invalid", errors: checked.errors, input });
  }
  // «Reemplazar» manda la versión que ya se le avisó, no la que leyó al abrir.
  const version = Number(form.get("replaceVersion") ?? form.get("version"));
  if (!(await updateProduct(db, { id, version }, checked.values))) {
    const current = await requireProduct(db, params.id);
    return reject(409, { kind: "stale", version: current.version, input });
  }
  throw redirect("/admin");
}

export async function clientAction({
  request,
  serverAction,
}: Route.ClientActionArgs) {
  return submitKeepingDraft(request, () => serverAction());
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
  const { email, categories, photo, version, saved, draft } = loaderData;
  return (
    <AdminShell email={email}>
      <ProductForm
        // El borrador llega cuando la página ya se pintó: los campos se rehacen.
        key={draft ? "borrador" : "guardado"}
        title="Editar producto"
        saveLabel="Guardar cambios"
        saved={saved}
        photo={photo}
        categories={categories}
        receipt={{ name: "version", value: String(version) }}
        draft={draft}
        problem={actionData}
      />
    </AdminShell>
  );
}
