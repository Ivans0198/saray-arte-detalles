import type { Pricing } from "./price";

export interface Product extends Pricing {
  id: number;
  slug: string;
  name: string;
  category: string;
  place: string;
  badge: string | null;
  photo: string;
  visible: boolean;
}

interface ProductRow {
  id: number;
  slug: string;
  name: string;
  category: string;
  place: string;
  price: number;
  discount_price: number | null;
  badge: string | null;
  photo: string;
  visible: number;
}

function toProduct({ discount_price, visible, ...row }: ProductRow): Product {
  return { ...row, discountPrice: discount_price, visible: visible === 1 };
}

const COLUMNS =
  "id, slug, name, category, place, price, discount_price, badge, photo, visible";

/** Lo que ve el cliente: solo los productos visibles. */
export async function listStoreProducts(db: D1Database): Promise<Product[]> {
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM products WHERE visible = 1 ORDER BY id`)
    .all<ProductRow>();
  return results.map(toProduct);
}

/** Lo que ve la administradora: también los ocultos. */
export async function listAllProducts(db: D1Database): Promise<Product[]> {
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM products ORDER BY id`)
    .all<ProductRow>();
  return results.map(toProduct);
}
