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

const PRODUCTS = `
  SELECT p.id, p.slug, p.name, c.name AS category, p.place, p.price,
         p.discount_price, p.badge, f.path AS photo, p.visible
  FROM products p
  JOIN categories c ON c.id = p.category_id
  JOIN product_photos f ON f.product_id = p.id AND f.position = 0`;

/** Lo que ve el cliente: solo los productos visibles. */
export async function listStoreProducts(db: D1Database): Promise<Product[]> {
  const { results } = await db
    .prepare(`${PRODUCTS} WHERE p.visible = 1 ORDER BY p.id`)
    .all<ProductRow>();
  return results.map(toProduct);
}

/** Lo que ve la administradora: también los ocultos. */
export async function listAllProducts(db: D1Database): Promise<Product[]> {
  const { results } = await db
    .prepare(`${PRODUCTS} ORDER BY p.id`)
    .all<ProductRow>();
  return results.map(toProduct);
}
