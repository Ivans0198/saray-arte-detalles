import { MAX_ID_DIGITS, MAX_ORDER_LINES, type OrderProduct } from "./order";
import { selectStoreProducts } from "./products.server";

const ID = `\\d{1,${MAX_ID_DIGITS}}`;
const IDS = new RegExp(`^${ID}(,${ID})*$`);

/** Los ids de `?ids=1,2`, o null si no son números o son demasiados. */
export function parseProductIds(text: string | null): number[] | null {
  if (text === null || !IDS.test(text)) return null;
  const ids = text.split(",").map(Number);
  return ids.length > MAX_ORDER_LINES ? null : ids;
}

/** Los de la lista que se ven hoy en la tienda. */
export async function listOrderProducts(
  db: D1Database,
  ids: number[],
): Promise<OrderProduct[]> {
  const products = await selectStoreProducts(db, {
    // En un solo valor: D1 admite 100 por consulta y un pedido puede traer más.
    clauses: "AND p.id IN (SELECT value FROM json_each(?)) ORDER BY p.id",
    values: [JSON.stringify(ids)],
  });
  return products.map(
    ({ id, slug, name, place, photo, price, discountPrice, availability }) => ({
      id,
      slug,
      name,
      place,
      photo,
      price,
      discountPrice,
      availability,
    }),
  );
}
