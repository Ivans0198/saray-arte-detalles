import { Link } from "react-router";
import { MAX_QUANTITY, type OrderProduct, addToOrder } from "../lib/order";
import { currentPrice } from "../lib/price";
import { updateOrder, useOrder } from "../lib/use-order";

interface AddOneProps {
  product: OrderProduct;
  onAdded: (product: OrderProduct) => void;
}

/** Suma una unidad desde la tarjeta. Un producto agotado no lo lleva. */
export function AddOne({ product, onAdded }: AddOneProps) {
  const { id, name, availability } = product;
  if (availability === "sold_out") return null;
  const add = () => {
    const line = { id, name, quantity: 1, price: currentPrice(product) };
    updateOrder((order) => addToOrder(order, line));
    onAdded(product);
  };
  return (
    <button type="button" className="button button-brown add-one" onClick={add}>
      Agregar <span className="visually-hidden">{name} al pedido</span>
    </button>
  );
}

/** El aviso de lo último que se agregó: uno para toda la lista. */
export function AddedNotice({ product }: { product: OrderProduct | null }) {
  const inOrder =
    useOrder().find((line) => line.id === product?.id)?.quantity ?? 0;
  return (
    <div role="status" className="added-notice">
      {product && inOrder > 0 && (
        <>
          <p>
            Agregaste {product.name}. Llevas {inOrder} en tu pedido
            {inOrder === MAX_QUANTITY && ", el máximo por producto"}.
          </p>
          <Link to="/pedido">Ver mi pedido</Link>
        </>
      )}
    </div>
  );
}
