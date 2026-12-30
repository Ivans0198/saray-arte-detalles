import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Pricing } from "../lib/price";
import { AVAILABILITY_LABELS, type Availability } from "../lib/product-rules";
import { Price } from "./price";

interface CardProduct extends Pricing {
  name: string;
  category: string;
  place: string;
  availability: Availability;
  badge: string | null;
  photo: string | null;
}

interface ProductCardProps {
  product: CardProduct;
  /** La dirección del detalle. Sin ella, la tarjeta no lleva enlace. */
  to?: string;
  /** El nivel de su título en la página. */
  heading?: "h2" | "h3";
  /** Va junto al precio. La vista previa del panel no lleva nada. */
  action?: ReactNode;
}

/** La tarjeta de la tienda. La vista previa del panel usa esta misma. */
export function ProductCard({
  product,
  to,
  heading: Heading = "h2",
  action,
}: ProductCardProps) {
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
      <Heading>
        {to ? <Link to={to}>{product.name}</Link> : product.name}
      </Heading>
      {availability !== "in_stock" && (
        <p className={`product-availability is-${availability}`}>
          {AVAILABILITY_LABELS[availability]}
        </p>
      )}
      <div className="product-card-buy">
        <Price price={product.price} discountPrice={product.discountPrice} />
        {action}
      </div>
    </article>
  );
}
