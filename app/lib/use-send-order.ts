import { useEffect, useRef, useState } from "react";
import { useNavigation, useRevalidator } from "react-router";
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

/** Los que llevan a otra página, no a otra parte de esta. */
const LINKS = 'a[href]:not([href^="#"])';

/** Lo último que eligió el cliente, o null si ya salió o va para otra página. */
function useLatestChoice(choice: string | null): { current: string | null } {
  const latestRef = useRef<string | null>(choice);
  useEffect(() => {
    latestRef.current = choice;
    return () => {
      latestRef.current = null;
    };
  }, [choice]);
  // Los enlaces de fuera, como Instagram, no pasan por el router.
  useEffect(() => {
    const onClick = ({ target }: MouseEvent) => {
      if (target instanceof Element && target.closest(LINKS)) {
        latestRef.current = null;
      }
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
    };
  }, []);
  return latestRef;
}

/** Comprueba el pedido con la tienda y abre WhatsApp si nada cambió. */
export function useSendOrder(request: SendRequest): {
  status: SendStatus;
  send: () => Promise<void>;
} {
  const choice = describeChoice(request);
  // Desde que toca un enlace hasta que llega la otra página, esta sigue montada.
  const isLeaving = useNavigation().state === "loading";
  const latestRef = useLatestChoice(isLeaving ? null : choice);
  // El resultado vale para lo que se envió: al cambiar algo, se empieza de nuevo.
  const [result, setResult] = useState<{ choice: string; status: SendStatus }>({
    choice,
    status: "idle",
  });
  const { revalidate } = useRevalidator();
  // Si mientras tanto se envió otra elección, el resultado ya es de esa.
  const finish = (status: SendStatus) =>
    setResult((current) =>
      current.choice === choice ? { choice, status } : current,
    );
  const send = async () => {
    const { order, shown, customer } = request;
    setResult({ choice, status: "checking" });
    // Tocó un enlace antes, pero sigue aquí y vuelve a enviar.
    latestRef.current = choice;
    const answer = await fetchOrderProducts(order.map(({ id }) => id));
    if (latestRef.current !== choice) {
      finish("idle");
      return;
    }
    if (answer === null) {
      finish("offline");
      return;
    }
    const { whatsapp, products } = answer;
    const reviewed = reviewOrder(order, products);
    if (!whatsapp || !isSameReview(reviewed, reviewOrder(order, shown))) {
      await revalidate();
      finish(latestRef.current === choice ? "changed" : "idle");
      return;
    }
    // En la misma pestaña: Safari bloquea una nueva después de esperar.
    window.location.assign(
      whatsappUrl(whatsapp, orderMessage(reviewed, customer)),
    );
    finish("opened");
  };
  return { status: result.choice === choice ? result.status : "idle", send };
}
