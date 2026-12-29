import type { Route } from "./+types/order-products";
import { getContact } from "../lib/contact.server";
import type { OrderAnswer } from "../lib/fetch-order-products";
import {
  listOrderProducts,
  parseProductIds,
} from "../lib/order-products.server";

/** Los productos de un pedido, con el precio y la disponibilidad de hoy. */
export async function loader({
  request,
  context,
}: Route.LoaderArgs): Promise<Response> {
  const ids = parseProductIds(new URL(request.url).searchParams.get("ids"));
  if (ids === null) {
    return new Response("Los productos del pedido no llegaron bien.", {
      status: 400,
    });
  }
  const { DB } = context.env;
  const [{ whatsapp }, products] = await Promise.all([
    getContact(DB),
    listOrderProducts(DB, ids),
  ]);
  const answer: OrderAnswer = { whatsapp, products };
  return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
}
