import { type StoreProduct, selectStoreProducts } from "./products.server";

export interface Highlights {
  /** La pieza de la semana, o null si no hay o no se puede mostrar. */
  weekly: StoreProduct | null;
  /** Los más pedidos. */
  top: StoreProduct[];
}

/** Lo que destaca la portada: solo productos visibles y con foto. */
export async function getHighlights(db: D1Database): Promise<Highlights> {
  const [weekly, top] = await Promise.all([
    selectStoreProducts(db, { clauses: "AND p.is_weekly = 1" }),
    selectStoreProducts(db, { clauses: "AND p.is_top = 1 ORDER BY p.id" }),
  ]);
  return { weekly: weekly[0] ?? null, top };
}
