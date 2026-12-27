import { Link } from "react-router";
import type { Route } from "./+types/admin-products";
import { AdminShell } from "../components/admin-shell";
import { Price } from "../components/price";
import { requireAdmin } from "../lib/auth.server";
import { AVAILABILITY_LABELS } from "../lib/product-rules";
import { type Product, listAllProducts } from "../lib/products.server";

export function meta() {
  return [
    { title: "Productos · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const admin = await requireAdmin(context.env, request);
  return {
    email: admin.email,
    products: await listAllProducts(context.env.DB),
  };
}

function visibilityText({ visible, photo }: Product): string {
  if (!visible) return "Oculto";
  return photo === null ? "Sin foto: no sale en la tienda" : "Visible";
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
      <span className="admin-visibility">{visibilityText(product)}</span>
      <Link to={`/admin/productos/${product.id}`} className="admin-edit">
        Editar <span className="visually-hidden">{product.name}</span>
      </Link>
    </li>
  );
}

export default function AdminProducts({ loaderData }: Route.ComponentProps) {
  const { email, products } = loaderData;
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
      {products.length === 0 ? (
        <p className="empty">Todavía no hay productos.</p>
      ) : (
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
      )}
    </AdminShell>
  );
}
