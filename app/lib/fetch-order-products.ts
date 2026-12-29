import type { OrderProduct } from "./order";

/** Lo que responde `/pedido/productos`. */
export interface OrderAnswer {
  /** El número de la tienda, o null si todavía no recibe pedidos. */
  whatsapp: string | null;
  products: OrderProduct[];
}

/** Los productos del pedido como están hoy, o null si no se pudo preguntar. */
export async function fetchOrderProducts(
  ids: number[],
): Promise<OrderAnswer | null> {
  try {
    const response = await fetch(`/pedido/productos?ids=${ids.join(",")}`);
    return response.ok ? await response.json<OrderAnswer>() : null;
  } catch {
    // Sin conexión: la pantalla lo dice y deja volver a intentar.
    return null;
  }
}
