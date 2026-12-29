import type { Route } from "./+types/store";
import { ProductCard } from "../components/product-card";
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
            <li key={product.id}>
              <ProductCard product={product} to={`/tienda/${product.slug}`} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
