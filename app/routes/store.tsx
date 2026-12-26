import type { Route } from "./+types/store";
import { Price } from "../components/price";
import { listStoreProducts } from "../lib/products.server";

export function meta() {
  return [{ title: "Tienda · Saray Arte & Detalles" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  return { products: await listStoreProducts(context.env.DB) };
}

export default function Store({ loaderData }: Route.ComponentProps) {
  const { products } = loaderData;
  return (
    <section className="container store">
      <h1>La tienda</h1>
      <p className="lead">
        Detalles únicos, artesanías y recuerdos con el encanto de Antioquia.
      </p>
      {products.length === 0 ? (
        <p className="empty">
          Pronto habrá productos nuevos. Vuelve en unos días.
        </p>
      ) : (
        <ul className="product-grid">
          {products.map((product) => (
            <li key={product.id} className="product-card">
              {product.badge && <span className="badge">{product.badge}</span>}
              <img src={product.photo} alt={product.name} loading="lazy" />
              <p className="product-meta">
                {product.category} · {product.place}
              </p>
              <h2>{product.name}</h2>
              <Price
                price={product.price}
                discountPrice={product.discountPrice}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
