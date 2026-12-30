import type { Category } from "./categories.server";
import { currentPrice } from "./price";
import { PLACES, type Place } from "./product-rules";
import type { StoreProduct } from "./products.server";
import { textKey } from "./text";

export const MAX_SEARCH_LENGTH = 80;
const PAGE_SIZE = 12;

export const SORT_LABELS = {
  destacados: "Destacados",
  "menor-precio": "Menor precio",
  "mayor-precio": "Mayor precio",
  nuevos: "Más nuevos",
} as const;
export type StoreSort = keyof typeof SORT_LABELS;
export const DEFAULT_SORT: StoreSort = "destacados";

/** Lo que el cliente busca en la tienda. Va completo en la dirección. */
export interface StoreQuery {
  search: string;
  /** Vacío: todas las categorías. */
  categoryIds: readonly number[];
  /** Null: todos los lugares. */
  place: Place | null;
  sort: StoreSort;
  page: number;
}

/** Las categorías y los lugares que se pueden filtrar. */
export interface StoreFacets {
  categories: readonly Category[];
  places: readonly Place[];
}

export interface StorePage {
  products: StoreProduct[];
  total: number;
  page: number;
  pageCount: number;
  /** El puesto del primero y del último de la página, desde 1. */
  first: number;
  last: number;
}

function isSort(text: string | null): text is StoreSort {
  return text !== null && Object.hasOwn(SORT_LABELS, text);
}

/** Lee la dirección. Lo que no se entiende, o ya no existe, se ignora. */
export function readStoreQuery(
  params: URLSearchParams,
  { categories, places }: StoreFacets,
): StoreQuery {
  const wanted = params.getAll("categoria");
  const sort = params.get("orden");
  const page = Number(params.get("pagina"));
  return {
    search: (params.get("q") ?? "").trim().slice(0, MAX_SEARCH_LENGTH),
    categoryIds: categories
      .map(({ id }) => id)
      .filter((id) => wanted.includes(String(id))),
    place: places.find((place) => place === params.get("lugar")) ?? null,
    sort: isSort(sort) ? sort : DEFAULT_SORT,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

/** La dirección de una búsqueda, sin lo que ya vale por defecto. */
export function storePath(query: StoreQuery): string {
  const params = new URLSearchParams();
  if (query.search) params.set("q", query.search);
  for (const id of query.categoryIds) params.append("categoria", String(id));
  if (query.place) params.set("lugar", query.place);
  if (query.sort !== DEFAULT_SORT) params.set("orden", query.sort);
  if (query.page > 1) params.set("pagina", String(query.page));
  const text = params.toString();
  return text ? `/tienda?${text}` : "/tienda";
}

/** Si la búsqueda deja productos por fuera. */
export function isFiltered({
  search,
  categoryIds,
  place,
}: StoreQuery): boolean {
  return search !== "" || categoryIds.length > 0 || place !== null;
}

/** Solo las que tienen productos. */
export function storeFacets(
  products: readonly StoreProduct[],
  categories: readonly Category[],
): StoreFacets {
  const usedCategories = new Set(products.map(({ categoryId }) => categoryId));
  const usedPlaces = new Set(products.map(({ place }) => place));
  return {
    categories: categories.filter(({ id }) => usedCategories.has(id)),
    places: PLACES.filter((place) => usedPlaces.has(place)),
  };
}

function filterProducts(
  products: readonly StoreProduct[],
  { search, categoryIds, place }: StoreQuery,
): StoreProduct[] {
  const words = textKey(search).split(" ");
  return products.filter((product) => {
    if (categoryIds.length > 0 && !categoryIds.includes(product.categoryId)) {
      return false;
    }
    if (place !== null && product.place !== place) return false;
    const text = textKey(
      `${product.name} ${product.category} ${product.place}`,
    );
    return words.every((word) => text.includes(word));
  });
}

const COMPARE: Record<
  StoreSort,
  (one: StoreProduct, other: StoreProduct) => number
> = {
  // La lista ya llega en este orden.
  destacados: () => 0,
  "menor-precio": (one, other) => currentPrice(one) - currentPrice(other),
  "mayor-precio": (one, other) => currentPrice(other) - currentPrice(one),
  nuevos: (one, other) => other.id - one.id,
};

/** Filtra, ordena y corta la página. Recibe los productos por destacados. */
export function browseProducts(
  products: readonly StoreProduct[],
  query: StoreQuery,
): StorePage {
  const found = filterProducts(products, query).sort(COMPARE[query.sort]);
  const total = found.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  const start = (page - 1) * PAGE_SIZE;
  const shown = found.slice(start, start + PAGE_SIZE);
  return {
    products: shown,
    total,
    page,
    pageCount,
    first: total === 0 ? 0 : start + 1,
    last: start + shown.length,
  };
}

/** Las páginas que se enlazan: los extremos y las vecinas. Null es un hueco. */
export function pageNumbers(
  page: number,
  pageCount: number,
): (number | null)[] {
  const isNear = (number: number) =>
    number === 1 || number === pageCount || Math.abs(number - page) <= 1;
  const all = Array.from({ length: pageCount }, (_, index) => index + 1);
  return all.flatMap((number) => {
    if (isNear(number)) return [number];
    // Un hueco de una sola página no ahorra nada: se enlaza.
    if (isNear(number - 1)) return [isNear(number + 1) ? number : null];
    return [];
  });
}
