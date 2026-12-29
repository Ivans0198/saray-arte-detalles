import { Link } from "react-router";
import type { ReviewedLine } from "../lib/order";
import { currentPrice, formatCop } from "../lib/price";
import { AVAILABILITY_LABELS } from "../lib/product-rules";
import { QuantityField } from "./quantity-field";

interface OrderLineProps {
  reviewed: ReviewedLine;
  /** Lo que costaba la última vez que el cliente lo vio, si cambió. */
  previousPrice: number | undefined;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}

function Description({
  reviewed: { product, isAvailable },
  previousPrice,
}: Pick<OrderLineProps, "reviewed" | "previousPrice">) {
  if (product === null) {
    return (
      <p className="order-line-notice">
        Ya no está en la tienda: no suma en el total.
      </p>
    );
  }
  if (!isAvailable)
    return (
      <p className="order-line-notice">Está agotado: no suma en el total.</p>
    );
  return (
    <>
      <p className="order-line-place">
        {product.place}
        {product.availability === "made_to_order" &&
          ` · ${AVAILABILITY_LABELS.made_to_order}`}
      </p>
      {previousPrice !== undefined &&
        previousPrice !== currentPrice(product) && (
          <p className="order-line-notice">
            Cambió de precio. Antes costaba {formatCop(previousPrice)}.
          </p>
        )}
    </>
  );
}

/** Un producto del pedido. Si ya no se puede pedir, solo se puede quitar. */
export function OrderLine({
  reviewed,
  previousPrice,
  onQuantity,
  onRemove,
}: OrderLineProps) {
  const { line, product, isAvailable, amount } = reviewed;
  const name = product?.name ?? line.name;
  return (
    <li className="order-line">
      {product && <img src={product.photo} alt="" />}
      <div className="order-line-text">
        <h2>
          {product ? <Link to={`/tienda/${product.slug}`}>{name}</Link> : name}
        </h2>
        <Description reviewed={reviewed} previousPrice={previousPrice} />
      </div>
      {isAvailable && (
        <div className="order-line-amount">
          <QuantityField
            name={name}
            value={line.quantity}
            onChange={onQuantity}
          />
          <strong>{formatCop(amount)}</strong>
        </div>
      )}
      <button
        type="button"
        className="order-line-remove"
        aria-label={`Quitar ${name}`}
        onClick={onRemove}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </li>
  );
}
