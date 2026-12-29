import { useState } from "react";
import { useRevalidator } from "react-router";
import { fetchOrderProducts } from "./fetch-order-products";
import {
  type Order,
  type OrderProduct,
  isSameReview,
  reviewOrder,
} from "./order";
import { type Customer, orderMessage, whatsappUrl } from "./order-message";

export type SendStatus =
  | "idle"
  | "checking"
  /** Algo cambió desde que el cliente lo vio: no se abrió WhatsApp. */
  | "changed"
  | "offline"
  | "opened";

interface SendRequest {
  order: Order;
  /** Los productos como los está viendo el cliente. */
  shown: readonly OrderProduct[];
  customer?: Customer;
}

/** Comprueba el pedido con la tienda y abre WhatsApp si nada cambió. */
export function useSendOrder(): {
  status: SendStatus;
  send: (request: SendRequest) => Promise<void>;
} {
  const [status, setStatus] = useState<SendStatus>("idle");
  const { revalidate } = useRevalidator();
  const send = async ({ order, shown, customer }: SendRequest) => {
    setStatus("checking");
    const answer = await fetchOrderProducts(order.map(({ id }) => id));
    if (answer === null) {
      setStatus("offline");
      return;
    }
    const { whatsapp, products } = answer;
    const reviewed = reviewOrder(order, products);
    if (!whatsapp || !isSameReview(reviewed, reviewOrder(order, shown))) {
      await revalidate();
      setStatus("changed");
      return;
    }
    // En la misma pestaña: Safari bloquea una nueva después de esperar.
    window.location.assign(
      whatsappUrl(whatsapp, orderMessage(reviewed, customer)),
    );
    setStatus("opened");
  };
  return { status, send };
}
