import { Form, Link } from "react-router";
import type { Route } from "./+types/admin-products";
import { Price } from "../components/price";
import { requireAdmin } from "../lib/auth.server";
import { listAllProducts } from "../lib/products.server";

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

export default function AdminProducts({ loaderData }: Route.ComponentProps) {
  const { email, products } = loaderData;
  return (
    <main className="container admin">
      <div className="admin-bar">
        <p>{email}</p>
        <Link to="/tienda">Ver la tienda</Link>
        <Form method="post" action="/admin/salir">
          <button className="button button-outline">Cerrar sesión</button>
        </Form>
      </div>
      <h1>Productos</h1>
      <p className="lead">Lo que hay en el catálogo de la tienda.</p>
      {products.length === 0 ? (
        <p className="empty">Todavía no hay productos.</p>
      ) : (
        <ul className="admin-list">
          {products.map((product) => (
            <li key={product.id}>
              <img src={product.photo} alt="" />
              <span className="admin-name">{product.name}</span>
              <span className="product-meta">
                {product.category} · {product.visible ? "Visible" : "Oculto"}
              </span>
              <Price
                price={product.price}
                discountPrice={product.discountPrice}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
