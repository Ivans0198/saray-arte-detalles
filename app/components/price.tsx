import { type Pricing, priceView } from "../lib/price";

/** El precio; con descuento, el anterior tachado y el nuevo al lado. */
export function Price({ price, discountPrice }: Pricing) {
  const { current, previous } = priceView({ price, discountPrice });
  return (
    <p className="price">
      {previous && (
        <>
          <span className="visually-hidden">Precio anterior: </span>
          <s className="price-previous">{previous}</s>
          <span className="visually-hidden">Precio nuevo: </span>
        </>
      )}
      <strong className="price-current">{current}</strong>
    </p>
  );
}
