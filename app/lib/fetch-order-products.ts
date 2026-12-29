import type { OrderProduct } from "./order";

/** Lo que responde `/pedido/productos`. */
export interface OrderAnswer {
  /** El número de la tienda, o null si todavía no recibe pedidos. */
  whatsapp: string | null;
  products: OrderProduct[];
}

/** Con más espera, es mejor decir que no hay conexión y dejar reintentar. */
const MAX_WAIT_MS = 15_000;

/** Los productos del pedido como están hoy, o null si no se pudo preguntar. */
export async function fetchOrderProducts(
  ids: number[],
): Promise<OrderAnswer | null> {
  try {
    const response = await fetch(`/pedido/productos?ids=${ids.join(",")}`, {
      signal: AbortSignal.timeout(MAX_WAIT_MS),
    });
    return response.ok ? await response.json<OrderAnswer>() : null;
  } catch {
    // Sin conexión, o sin respuesta a tiempo: la pantalla lo dice y deja volver a intentar.
    return null;
  }
}
