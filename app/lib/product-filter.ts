import type { Product } from "./products.server";
import { textKey } from "./text";

export interface ProductFilter {
  search: string;
  /** Null: todas las categorías. */
  categoryId: number | null;
}

/** La búsqueda que lleva la dirección: `?q=` y `?categoria=<id>`. */
export function readProductFilter(query: URLSearchParams): ProductFilter {
  const category = Number(query.get("categoria"));
  return {
    search: query.get("q") ?? "",
    categoryId: Number.isInteger(category) && category > 0 ? category : null,
  };
}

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
