import { useState } from "react";
import type { OrderProduct } from "../lib/order";
import type { StoreProduct } from "../lib/products.server";
import { AddOne, AddedNotice } from "./add-one";
import { ProductCard } from "./product-card";

interface ProductGridProps {
  products: StoreProduct[];
  /** El nivel del título de cada tarjeta en la página. */
  heading?: "h2" | "h3";
}

/** Los productos que se pueden abrir o agregar al pedido. */
export function ProductGrid({ products, heading }: ProductGridProps) {
  const [added, setAdded] = useState<OrderProduct | null>(null);
  return (
    <>
      <ul className="product-grid">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard
              product={product}
              to={`/tienda/${product.slug}`}
              heading={heading}
              action={<AddOne product={product} onAdded={setAdded} />}
            />
          </li>
        ))}
      </ul>
      <AddedNotice product={added} />
    </>
  );
}
