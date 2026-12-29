import { type StoreProduct, selectStoreProducts } from "./products.server";

export interface ProductDetail extends StoreProduct {
  description: string;
  material: string;
  size: string;
  /** En su orden: la primera es la principal. */
  photos: string[];
}

type DetailTexts = Pick<ProductDetail, "description" | "material" | "size">;

const MAX_SUGGESTIONS = 3;

/** El producto con esa dirección, o null si no se ve en la tienda. */
export async function findStoreProduct(
  db: D1Database,
  slug: string,
): Promise<ProductDetail | null> {
  const [product] = await selectStoreProducts(db, {
    clauses: "AND p.slug = ?",
    values: [slug],
  });
  if (!product) return null;
  const [texts, photos] = await Promise.all([
    db
      .prepare("SELECT description, material, size FROM products WHERE id = ?")
      .bind(product.id)
      .first<DetailTexts>(),
    db
      .prepare(
        "SELECT path FROM product_photos WHERE product_id = ? ORDER BY position",
      )
      .bind(product.id)
      .all<{ path: string }>(),
  ]);
  // Se eliminó entre una consulta y la otra.
  if (texts === null) return null;
  return {
    ...product,
    ...texts,
    photos: photos.results.map(({ path }) => path),
  };
}

/** Otros productos de la tienda, primero los de su categoría. */
export function listSuggestions(
  db: D1Database,
  { id, categoryId }: Pick<StoreProduct, "id" | "categoryId">,
): Promise<StoreProduct[]> {
  return selectStoreProducts(db, {
    clauses: `AND p.id <> ?
            ORDER BY p.category_id = ? DESC, p.id LIMIT ?`,
    values: [id, categoryId, MAX_SUGGESTIONS],
  });
}
