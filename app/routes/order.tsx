import "../styles/order.css";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useRevalidator } from "react-router";
import type { Route } from "./+types/order";
import { OrderLine } from "../components/order-line";
import { OrderSummary } from "../components/order-summary";
import { fetchOrderProducts } from "../lib/fetch-order-products";
import {
  type Order as OrderLines,
  type OrderProduct,
  changedPrices,
  orderTotals,
  removeFromOrder,
  reviewOrder,
  setQuantity,
  withCurrentPrices,
} from "../lib/order";
import { readOrder, updateOrder, useOrder } from "../lib/use-order";

interface CheckedOrder {
  /** Los productos por los que se preguntó. */
  checkedIds: number[];
  /** Los que se ven hoy en la tienda; nulo si no hubo respuesta. */
  products: OrderProduct[] | null;
  previousPrices: Record<number, number>;
}

export function meta() {
  return [{ title: "Mi pedido · Saray Arte & Detalles" }];
}

/** El pedido está en el navegador: se pregunta desde allí por sus productos. */
export async function clientLoader(): Promise<CheckedOrder> {
  const order = readOrder();
  const checkedIds = order.map(({ id }) => id);
  if (checkedIds.length === 0) {
    return { checkedIds, products: [], previousPrices: {} };
  }
  const answer = await fetchOrderProducts(checkedIds);
  if (answer === null) {
    return { checkedIds, products: null, previousPrices: {} };
  }
  const { products } = answer;
  const previousPrices = changedPrices(reviewOrder(order, products));
  updateOrder((current) => withCurrentPrices(current, products));
  return { checkedIds, products, previousPrices };
}
clientLoader.hydrate = true as const;

function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="container order">
      <h1 tabIndex={-1}>Mi pedido</h1>
      {children}
    </div>
  );
}

function EmptyOrder() {
  return (
    <div className="empty order-message">
      <p>Tu pedido está vacío.</p>
      <Link to="/tienda" className="button button-primary">
        Ver la tienda
      </Link>
    </div>
  );
}

/**
 * Los avisos de precio siguen mientras la pantalla esté abierta: al volver a
 * consultar, lo guardado ya tiene el precio nuevo y no habría de qué avisar.
 */
function useShownPrices(
  latest: Record<number, number>,
): Record<number, number> {
  const [seen, setSeen] = useState(latest);
  const [shown, setShown] = useState(latest);
  if (latest !== seen) {
    setSeen(latest);
    // Se queda el primero que vio.
    setShown({ ...latest, ...shown });
  }
  return shown;
}

function Unchecked({ order }: { order: OrderLines }) {
  const { state, revalidate } = useRevalidator();
  const isBusy = state !== "idle";
  return (
    <div className="order-message">
      <p role="alert" className="form-error">
        No pudimos consultar los precios de hoy. Revisa tu conexión: tu pedido
        sigue aquí.
      </p>
      <ul className="order-names">
        {order.map(({ id, name, quantity }) => (
          <li key={id}>
            {quantity} × {name}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="button button-primary"
        disabled={isBusy}
        onClick={() => void revalidate()}
      >
        {isBusy ? "Consultando…" : "Intentar de nuevo"}
      </button>
    </div>
  );
}

function CheckedLines({
  order,
  products,
  previousPrices,
}: {
  order: OrderLines;
  products: OrderProduct[];
  previousPrices: Record<number, number>;
}) {
  const reviewed = reviewOrder(order, products);
  const remove = (id: number) => {
    updateOrder((current) => removeFromOrder(current, id));
    // El botón que tenía el foco ya no está.
    document.querySelector<HTMLElement>(".order h1")?.focus();
  };
  return (
    <div className="order-columns">
      <ul className="order-lines">
        {reviewed.map((entry) => {
          const { id } = entry.line;
          return (
            <OrderLine
              key={id}
              reviewed={entry}
              previousPrice={previousPrices[id]}
              onQuantity={(quantity) =>
                updateOrder((current) => setQuantity(current, id, quantity))
              }
              onRemove={() => remove(id)}
            />
          );
        })}
      </ul>
      <OrderSummary {...orderTotals(reviewed)} />
    </div>
  );
}

export default function Order({ loaderData }: Route.ComponentProps) {
  const { checkedIds, products } = loaderData;
  const previousPrices = useShownPrices(loaderData.previousPrices);
  const order = useOrder();
  const { revalidate } = useRevalidator();
  // Los que se agregaron después, en otra pestaña, esperan su precio.
  const checked = order.filter(({ id }) => checkedIds.includes(id));
  const hasNew = checked.length < order.length;
  useEffect(() => {
    if (hasNew) void revalidate();
  }, [hasNew, revalidate]);

  if (order.length === 0) {
    return (
      <Screen>
        <EmptyOrder />
      </Screen>
    );
  }
  return (
    <Screen>
      <p className="lead">
        Revisa tus productos y cuántos quieres de cada uno.
      </p>
      {products === null ? (
        <Unchecked order={order} />
      ) : (
        <CheckedLines
          order={checked}
          products={products}
          previousPrices={previousPrices}
        />
      )}
    </Screen>
  );
}

export function HydrateFallback() {
  return (
    <Screen>
      <p className="lead">Cargando tu pedido…</p>
    </Screen>
  );
}
