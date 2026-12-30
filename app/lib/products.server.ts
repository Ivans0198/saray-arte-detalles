import type { Pricing } from "./price";
import type { Availability, Place } from "./product-rules";

export interface Product extends Pricing {
  id: number;
  slug: string;
  name: string;
  category: string;
  categoryId: number;
  place: Place;
  availability: Availability;
  badge: string | null;
  /** La foto principal, o null si todavía no tiene. */
  photo: string | null;
  visible: boolean;
}

/** En la tienda no entra un producto sin foto. */
export interface StoreProduct extends Product {
  photo: string;
}

type ProductRow<P extends Product> = Omit<P, "discountPrice" | "visible"> & {
  discount_price: number | null;
  visible: number;
};

const PRODUCTS = `
  SELECT p.id, p.slug, p.name, c.name AS category,
         p.category_id AS categoryId, p.place, p.availability,
         p.price, p.discount_price, p.badge, f.path AS photo, p.visible
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN product_photos f ON f.product_id = p.id AND f.position = 0`;

function toProduct<P extends Product>({
  discount_price,
  visible,
  ...row
}: ProductRow<P>) {
  return { ...row, discountPrice: discount_price, visible: visible === 1 };
}

interface Selection {
  /** Lo que sigue a las condiciones de la tienda: `AND`, `ORDER BY`, `LIMIT`. */
  clauses: string;
  values?: unknown[];
}

/** La tienda no muestra lo oculto ni lo que todavía no tiene foto. */
export async function selectStoreProducts(
  db: D1Database,
  { clauses, values = [] }: Selection,
): Promise<StoreProduct[]> {
  const { results } = await db
    .prepare(
      `${PRODUCTS} WHERE p.visible = 1 AND f.path IS NOT NULL ${clauses}`,
    )
    .bind(...values)
    .all<ProductRow<StoreProduct>>();
  return results.map(toProduct);
}

/**
 * Lo que ve el cliente: solo los productos visibles que tienen foto. Primero la
 * pieza de la semana, después los más pedidos y después los más nuevos.
 */
export function listStoreProducts(db: D1Database): Promise<StoreProduct[]> {
  return selectStoreProducts(db, {
    clauses: "ORDER BY p.is_weekly DESC, p.is_top DESC, p.id DESC",
  });
}

/** Lo que ve la administradora: también los ocultos y los que no tienen foto. */
export async function listAllProducts(db: D1Database): Promise<Product[]> {
  const { results } = await db
    .prepare(`${PRODUCTS} ORDER BY p.id`)
    .all<ProductRow<Product>>();
  return results.map(toProduct);
}
