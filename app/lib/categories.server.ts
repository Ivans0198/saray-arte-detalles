export interface Category {
  id: number;
  name: string;
}

/** Las categorías, en el orden que eligió la administradora. */
export async function listCategories(db: D1Database): Promise<Category[]> {
  const { results } = await db
    .prepare("SELECT id, name FROM categories ORDER BY position, id")
    .all<Category>();
  return results;
}
