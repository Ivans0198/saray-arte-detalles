import { Link } from "react-router";
import type { HomeCategory } from "../lib/home-categories.server";
import type { StoreProduct } from "../lib/products.server";
import { ProductGrid } from "./product-grid";

/** Cada categoría abre la tienda ya filtrada. */
export function HomeCategories({ categories }: { categories: HomeCategory[] }) {
  if (categories.length === 0) return null;
  return (
    <section className="container" aria-labelledby="home-categories">
      <div className="home-heading">
        <h2 id="home-categories">Explora por categoría</h2>
        <Link to="/tienda">
          Ver todo el catálogo <span aria-hidden="true">→</span>
        </Link>
      </div>
      <ul className="home-categories">
        {categories.map(({ id, name, photo }) => (
          <li key={id}>
            <Link to={`/tienda?categoria=${id}`}>
              <img src={photo} alt="" loading="lazy" />
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TopProducts({ products }: { products: StoreProduct[] }) {
  if (products.length === 0) return null;
  return (
    <section className="container home-top" aria-labelledby="home-top">
      <h2 id="home-top">Los más pedidos</h2>
      <ProductGrid products={products} heading="h3" />
    </section>
  );
}
