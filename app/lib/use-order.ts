import { useSyncExternalStore } from "react";
import { type Order, parseOrder } from "./order";

const STORAGE_KEY = "saray.pedido.v1";
const EMPTY: Order = [];

let last: { text: string | null; order: Order } = { text: null, order: EMPTY };
/** Lo que el navegador no dejó guardar: vive mientras la página está abierta. */
let unsaved: string | null = null;
const listeners = new Set<() => void>();

function readText(): string | null {
  if (unsaved !== null) return unsaved;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // El navegador tiene bloqueado el almacenamiento: no hay nada guardado.
    return null;
  }
}

/** El pedido de este navegador. Devuelve el mismo objeto si no ha cambiado. */
export function readOrder(): Order {
  const text = readText();
  if (text !== last.text) last = { text, order: parseOrder(text) };
  return last.order;
}

/** Cambia el pedido a partir de lo último guardado, también en otra pestaña. */
export function updateOrder(change: (order: Order) => Order): void {
  const text = JSON.stringify(change(readOrder()));
  try {
    localStorage.setItem(STORAGE_KEY, text);
    unsaved = null;
  } catch {
    // Bloqueado o lleno: el pedido sigue sirviendo en esta página.
    unsaved = text;
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  // Al volver atrás el navegador muestra la página como quedó.
  window.addEventListener("pageshow", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener("pageshow", listener);
  };
}

/** El pedido, al día con los demás componentes y pestañas. */
export function useOrder(): Order {
  return useSyncExternalStore(subscribe, readOrder, () => EMPTY);
}
