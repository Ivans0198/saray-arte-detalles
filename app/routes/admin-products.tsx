import {
  Link,
  type ShouldRevalidateFunctionArgs,
  data,
  useSearchParams,
} from "react-router";
import type { Route } from "./+types/admin-products";
import { ContactMissing } from "../components/contact-missing";
import { AdminShell } from "../components/admin-shell";
import { Price } from "../components/price";
import { ProductCounters, ProductFilters } from "../components/product-filters";
import {
  type VisibilityResult,
  VisibilityToggle,
} from "../components/visibility-toggle";
import { requireAdmin } from "../lib/auth.server";
import { listCategories } from "../lib/categories.server";
import { getContact } from "../lib/contact.server";
import { filterProducts, readProductFilter } from "../lib/product-filter";
import { countProducts, setVisibility } from "../lib/product-list.server";
import { AVAILABILITY_LABELS } from "../lib/product-rules";
import { type Product, listAllProducts } from "../lib/products.server";
import { sendOrFail } from "../lib/send-or-fail";

export function meta() {
  return [
    { title: "Productos · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  const [products, categories, contact] = await Promise.all([
    listAllProducts(context.env.DB),
    listCategories(context.env.DB),
    getContact(context.env.DB),
  ]);
  return {
    email,
    categories,
    counts: countProducts(products),
    products,
    canReceiveOrders: contact.whatsapp !== null,
  };
}

/** Buscar no vuelve a pedir la lista: se filtra la que ya está cargada. */
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs): boolean {
  const isSearching =
    formMethod !== "POST" &&
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.search !== nextUrl.search;
  return isSearching ? false : defaultShouldRevalidate;
}

export async function action({ request, context }: Route.ActionArgs) {
  await requireAdmin(context.env, request);
  const form = await request.formData();
  const visible = form.get("visible");
  if (visible !== "0" && visible !== "1") throw data(null, { status: 400 });
  const id = Number(form.get("id"));
  const change = Number.isInteger(id)
    ? await setVisibility(context.env.DB, id, visible === "1")
    : "missing";
  if (change === "missing") throw data(null, { status: 404 });
  const result: VisibilityResult = { id, outcome: change };
  return data(result, { status: change === "saved" ? 200 : 409 });
}

export async function clientAction({
  request,
  serverAction,
}: Route.ClientActionArgs) {
  const id = Number((await request.clone().formData()).get("id"));
  return sendOrFail<VisibilityResult>(() => serverAction(), {
    id,
    outcome: "failed",
  });
}

function ProductRow({ product }: { product: Product }) {
  return (
    <li>
      {product.photo === null ? (
        <span aria-hidden="true" className="admin-no-photo" />
      ) : (
        <img src={product.photo} alt="" />
      )}
      <span className="admin-name">{product.name}</span>
      <span className="admin-category">{product.category}</span>
      <Price price={product.price} discountPrice={product.discountPrice} />
      <span className={`availability availability-${product.availability}`}>
        {AVAILABILITY_LABELS[product.availability]}
      </span>
      <VisibilityToggle product={product} />
      <Link to={`/admin/productos/${product.id}`} className="admin-edit">
        Editar <span className="visually-hidden">{product.name}</span>
      </Link>
    </li>
  );
}

function ProductTable({ products }: { products: Product[] }) {
  return (
    <div className="admin-table">
      {/* Para la vista: cada fila ya se entiende sola al leerla en voz alta. */}
      <div aria-hidden="true" className="admin-heading">
        <span>Producto</span>
        <span>Categoría</span>
        <span>Precio</span>
        <span>Existencia</span>
        <span>Visible</span>
        <span />
      </div>
      <ul className="admin-list">
        {products.map((product) => (
          <ProductRow key={product.id} product={product} />
        ))}
      </ul>
    </div>
  );
}

function FilterStatus({ shown, total }: { shown: number; total: number }) {
  if (shown === 0) {
    return (
      <div className="empty product-no-results">
        <p role="status">Ningún producto coincide con los filtros.</p>
        <Link to="/admin" className="button button-outline">
          Quitar los filtros
        </Link>
      </div>
    );
  }
  return (
    <div className="product-filters-status">
      <p role="status">{`Ves ${shown} de ${total} productos.`}</p>
      <Link to="/admin">Quitar los filtros</Link>
    </div>
  );
}

export default function AdminProducts({ loaderData }: Route.ComponentProps) {
  const { email, categories, counts, products, canReceiveOrders } = loaderData;
  const [query] = useSearchParams();
  const filter = readProductFilter(query);
  const shown = filterProducts(products, filter);
  const total = products.length;
  const isFiltered = filter.search.trim() !== "" || filter.categoryId !== null;
  return (
    <AdminShell email={email}>
      <div className="admin-title">
        <div>
          <h1>Productos</h1>
          <p className="admin-lead">Lo que hay en el catálogo de la tienda.</p>
        </div>
        <Link to="/admin/productos/nuevo" className="button button-primary">
          <span aria-hidden="true">+&nbsp;</span>Nuevo producto
        </Link>
      </div>
      {!canReceiveOrders && <ContactMissing />}
      <ProductCounters counts={counts} />
      <ProductFilters filter={filter} categories={categories} />
      {isFiltered && total > 0 && (
        <FilterStatus shown={shown.length} total={total} />
      )}
      {total === 0 && <p className="empty">Todavía no hay productos.</p>}
      {shown.length > 0 && <ProductTable products={shown} />}
    </AdminShell>
  );
}
