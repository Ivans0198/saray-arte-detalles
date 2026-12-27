import { Link, data } from "react-router";
import type { Route } from "./+types/admin-products";
import { AdminShell } from "../components/admin-shell";
import { Price } from "../components/price";
import { ProductCounters, ProductFilters } from "../components/product-filters";
import {
  type VisibilityResult,
  VisibilityToggle,
} from "../components/visibility-toggle";
import { requireAdmin } from "../lib/auth.server";
import { listCategories } from "../lib/categories.server";
import {
  type ProductFilter,
  countProducts,
  filterProducts,
  setVisibility,
} from "../lib/product-list.server";
import { AVAILABILITY_LABELS } from "../lib/product-rules";
import { type Product, listAllProducts } from "../lib/products.server";
import { sendOrFail } from "../lib/send-or-fail";

export function meta() {
  return [
    { title: "Productos · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

function readFilter(url: string): ProductFilter {
  const query = new URL(url).searchParams;
  const category = Number(query.get("categoria"));
  return {
    search: query.get("q") ?? "",
    categoryId: Number.isInteger(category) && category > 0 ? category : null,
  };
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  const [products, categories] = await Promise.all([
    listAllProducts(context.env.DB),
    listCategories(context.env.DB),
  ]);
  const filter = readFilter(request.url);
  return {
    email,
    categories,
    filter,
    counts: countProducts(products),
    total: products.length,
    products: filterProducts(products, filter),
  };
}

function answer(result: VisibilityResult, status: number) {
  return data(result, { status });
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
  return answer(change, change === "saved" ? 200 : 409);
}

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  return sendOrFail<VisibilityResult>(() => serverAction(), "failed");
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
  const { email, categories, filter, counts, total, products } = loaderData;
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
      <ProductCounters counts={counts} />
      <ProductFilters filter={filter} categories={categories} />
      {isFiltered && <FilterStatus shown={products.length} total={total} />}
      {total === 0 && <p className="empty">Todavía no hay productos.</p>}
      {products.length > 0 && <ProductTable products={products} />}
    </AdminShell>
  );
}
