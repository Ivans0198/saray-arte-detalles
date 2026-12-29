import { useState } from "react";
import { Link } from "react-router";
import { MAX_QUANTITY, type OrderProduct, addToOrder } from "../lib/order";
import { currentPrice } from "../lib/price";
import { updateOrder, useOrder } from "../lib/use-order";
import { OrderNow } from "./order-now";
import { QuantityField } from "./quantity-field";

interface AddToOrderProps {
  product: OrderProduct;
  /** Si la tienda tiene un WhatsApp al que pedirle. */
  isOpen: boolean;
}

/** Cuántos lleva y el botón para agregarlos al pedido. */
export function AddToOrder({ product, isOpen }: AddToOrderProps) {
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
      {isOpen ? (
        <OrderNow product={product} quantity={quantity} />
      ) : (
        <p className="product-notice">
          Por ahora la tienda no recibe pedidos. Puedes ir armando el tuyo.
        </p>
      )}
    </div>
  );
}
