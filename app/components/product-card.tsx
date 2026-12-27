import type { Pricing } from "../lib/price";
import { AVAILABILITY_LABELS, type Availability } from "../lib/product-rules";
import { Price } from "./price";

interface ProductCardProps extends Pricing {
  name: string;
  category: string;
  place: string;
  availability: Availability;
  badge: string | null;
  photo: string | null;
}

/** La tarjeta de la tienda. La vista previa del panel usa esta misma. */
export function ProductCard({ product }: { product: ProductCardProps }) {
  const { availability, badge, photo } = product;
  return (
    <article className="product-card">
      {badge && <span className="badge">{badge}</span>}
      {photo === null ? (
        <p className="product-no-photo">Sin foto</p>
      ) : (
        <img src={photo} alt={product.name} loading="lazy" />
      )}
      <p className="product-meta">
        {product.category} · {product.place}
      </p>
      <h2>{product.name}</h2>
      {availability !== "in_stock" && (
        <p className={`product-availability is-${availability}`}>
          {AVAILABILITY_LABELS[availability]}
        </p>
      )}
      <Price price={product.price} discountPrice={product.discountPrice} />
    </article>
  );
}
