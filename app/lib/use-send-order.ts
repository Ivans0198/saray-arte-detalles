import { useEffect, useRef, useState } from "react";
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
  /** Algo cambió en la tienda desde que el cliente lo vio: no se abrió. */
  | "changed"
  | "offline"
  | "opened";

interface SendRequest {
  order: Order;
  /** Los productos como los está viendo el cliente. */
  shown: readonly OrderProduct[];
  customer?: Customer;
}

/** Lo que decide el cliente, para saber si lo cambió mientras se comprueba. */
function describeChoice({ order, customer }: SendRequest): string {
  const quantities = order.map(({ id, quantity }) => [id, quantity]);
  return JSON.stringify([quantities, customer]);
}

/** Lo último que eligió el cliente, o null si ya salió de la pantalla. */
function useLatestChoice(choice: string): { current: string | null } {
  const latest = useRef<string | null>(choice);
  useEffect(() => {
    latest.current = choice;
    return () => {
      latest.current = null;
    };
  }, [choice]);
  return latest;
}

/** Comprueba el pedido con la tienda y abre WhatsApp si nada cambió. */
export function useSendOrder(request: SendRequest): {
  status: SendStatus;
  send: () => Promise<void>;
} {
  const choice = describeChoice(request);
  const latest = useLatestChoice(choice);
  // El resultado vale para lo que se envió: al cambiar algo, se empieza de nuevo.
  const [result, setResult] = useState<{ choice: string; status: SendStatus }>({
    choice,
    status: "idle",
  });
  const { revalidate } = useRevalidator();
  const setStatus = (status: SendStatus) => setResult({ choice, status });
  const send = async () => {
    const { order, shown, customer } = request;
    setStatus("checking");
    const answer = await fetchOrderProducts(order.map(({ id }) => id));
    if (latest.current !== choice) return;
    if (answer === null) {
      setStatus("offline");
      return;
    }
    const { whatsapp, products } = answer;
    const reviewed = reviewOrder(order, products);
    if (!whatsapp || !isSameReview(reviewed, reviewOrder(order, shown))) {
      await revalidate();
      if (latest.current === choice) setStatus("changed");
      return;
    }
    // En la misma pestaña: Safari bloquea una nueva después de esperar.
    window.location.assign(
      whatsappUrl(whatsapp, orderMessage(reviewed, customer)),
    );
    setStatus("opened");
  };
  return { status: result.choice === choice ? result.status : "idle", send };
}
