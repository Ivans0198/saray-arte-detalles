import type { Product } from "./products.server";
import { textKey } from "./text";

export interface ProductFilter {
  search: string;
  /** Null: todas las categorías. */
  categoryId: number | null;
}

export interface ProductCounts {
  published: number;
  soldOut: number;
  hidden: number;
}

export type VisibilityChange = "saved" | "without-photo" | "missing";

/** Los que contienen lo buscado, sin importar tildes ni mayúsculas. */
export function filterProducts(
  products: readonly Product[],
  { search, categoryId }: ProductFilter,
): Product[] {
  const wanted = textKey(search);
  return products.filter(
    (product) =>
      textKey(product.name).includes(wanted) &&
      (categoryId === null || product.categoryId === categoryId),
  );
}

/** Un producto puede contar en más de uno. */
export function countProducts(products: readonly Product[]): ProductCounts {
  const count = (matches: (product: Product) => boolean) =>
    products.filter(matches).length;
  return {
    published: count(({ visible, photo }) => visible && photo !== null),
    soldOut: count(({ availability }) => availability === "sold_out"),
    hidden: count(({ visible }) => !visible),
  };
}

/**
 * Muestra u oculta un producto en la tienda. No sube su versión: el formulario
 * no toca este dato, y avisaría de un cambio que no le afecta.
 */
export async function setVisibility(
  db: D1Database,
  id: number,
  isVisible: boolean,
): Promise<VisibilityChange> {
  const hasPhoto =
    "EXISTS (SELECT 1 FROM product_photos WHERE product_id = products.id)";
  const { meta } = await db
    .prepare(
      `UPDATE products SET visible = ? WHERE id = ?${isVisible ? ` AND ${hasPhoto}` : ""}`,
    )
    .bind(isVisible ? 1 : 0, id)
    .run();
  if (meta.changes > 0) return "saved";
  const product = await db
    .prepare("SELECT 1 FROM products WHERE id = ?")
    .bind(id)
    .first();
  return product ? "without-photo" : "missing";
}
