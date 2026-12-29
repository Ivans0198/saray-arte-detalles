import { useState } from "react";
import type { OrderProduct } from "../lib/order";
import { currentPrice, formatCop } from "../lib/price";
import { useSendOrder } from "../lib/use-send-order";
import { WhatsappIcon } from "./whatsapp-icon";

interface OrderNowProps {
  product: OrderProduct;
  quantity: number;
}

/** Pide un solo producto por WhatsApp, sin tocar «Mi pedido». */
export function OrderNow({ product, quantity }: OrderNowProps) {
  const { id, name } = product;
  const price = currentPrice(product);
  const [askedPrice, setAskedPrice] = useState(price);
  const { status, send } = useSendOrder({
    order: [{ id, name, quantity, price }],
    shown: [product],
  });
  const isChecking = status === "checking";
  const open = () => {
    if (isChecking) return;
    setAskedPrice(price);
    void send();
  };
  return (
    <div className="order-now">
      <button
        type="button"
        className="button button-whatsapp"
        // Con `disabled`, quien usa el teclado perdería su lugar.
        aria-disabled={isChecking}
        onClick={open}
      >
        <WhatsappIcon />
        {isChecking ? "Comprobando…" : "Pedir ahora por WhatsApp"}
      </button>
      <div role="alert">
        {status === "changed" && (
          <p className="product-notice">
            Este producto acaba de cambiar.{" "}
            {askedPrice !== price && `Antes costaba ${formatCop(askedPrice)}. `}
            Revísalo y vuelve a pedirlo.
          </p>
        )}
        {status === "offline" && (
          <p className="product-notice">
            No pudimos comprobar el producto. Revisa tu conexión y vuelve a
            intentar.
          </p>
        )}
      </div>
      <p className="order-now-note">
        El pago y el envío se coordinan por WhatsApp con Saray Arte &amp;
        Detalles.
      </p>
    </div>
  );
}
