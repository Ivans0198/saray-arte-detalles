import { useState } from "react";
import { Link } from "react-router";
import { MAX_QUANTITY, addToOrder } from "../lib/order";
import { type Pricing, currentPrice } from "../lib/price";
import type { Availability } from "../lib/product-rules";
import { updateOrder, useOrder } from "../lib/use-order";
import { QuantityField } from "./quantity-field";

interface AddToOrderProps {
  product: Pricing & { id: number; name: string; availability: Availability };
}

/** Cuántos lleva y el botón para agregarlos al pedido. */
export function AddToOrder({ product }: AddToOrderProps) {
  const { id, name, availability } = product;
  const [quantity, setQuantity] = useState(1);
  const [wasAdded, setWasAdded] = useState(false);
  const inOrder = useOrder().find((line) => line.id === id)?.quantity ?? 0;
  if (availability === "sold_out") {
    return (
      <p className="product-notice">
        Está agotado: por ahora no lo puedes pedir.
      </p>
    );
  }
  const add = () => {
    const line = { id, name, quantity, price: currentPrice(product) };
    updateOrder((order) => addToOrder(order, line));
    setQuantity(1);
    setWasAdded(true);
  };
  return (
    <div className="add-to-order">
      <QuantityField name={name} value={quantity} onChange={setQuantity} />
      <button type="button" className="button button-brown" onClick={add}>
        Agregar al pedido
      </button>
      <div role="status">
        {wasAdded && inOrder > 0 && (
          <p className="product-notice">
            <span>
              Llevas {inOrder} en tu pedido
              {inOrder === MAX_QUANTITY && ", el máximo por producto"}.
            </span>
            <Link to="/pedido">Ver mi pedido</Link>
          </p>
        )}
      </div>
    </div>
  );
}
