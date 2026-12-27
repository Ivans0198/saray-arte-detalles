import { textKey } from "./text";

export interface Category {
  id: number;
  name: string;
}

export interface CategoryWithCount extends Category {
  productCount: number;
}

type CategoryChange = "saved" | "repeated" | "missing";

/** Las categorías, en el orden que eligió la administradora. */
export async function listCategories(db: D1Database): Promise<Category[]> {
  const { results } = await db
    .prepare("SELECT id, name FROM categories ORDER BY position, id")
    .all<Category>();
  return results;
}

/** Con cuántos productos tiene cada una, también los ocultos. */
export async function listCategoriesWithCounts(
  db: D1Database,
): Promise<CategoryWithCount[]> {
  const { results } = await db
    .prepare(
      `SELECT c.id, c.name, COUNT(p.id) AS productCount
       FROM categories c LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id ORDER BY c.position, c.id`,
    )
    .all<CategoryWithCount>();
  return results;
}

/** Agrega una al final. */
export async function createCategory(
  db: D1Database,
  name: string,
): Promise<Exclude<CategoryChange, "missing">> {
  const { meta } = await db
    .prepare(
      `INSERT INTO categories (name, name_key, position)
       SELECT ?, ?, COALESCE(MAX(position) + 1, 0) FROM categories
       WHERE true ON CONFLICT (name_key) DO NOTHING`,
    )
    .bind(name, textKey(name))
    .run();
  return meta.changes > 0 ? "saved" : "repeated";
}

async function categoryExists(db: D1Database, id: number): Promise<boolean> {
  const found = await db
    .prepare("SELECT 1 FROM categories WHERE id = ?")
    .bind(id)
    .first();
  return found !== null;
}

export async function renameCategory(
  db: D1Database,
  { id, name }: Category,
): Promise<CategoryChange> {
  const key = textKey(name);
  const { meta } = await db
    .prepare(
      `UPDATE categories SET name = ?, name_key = ? WHERE id = ?
       AND NOT EXISTS (SELECT 1 FROM categories WHERE name_key = ? AND id <> ?)`,
    )
    .bind(name, key, id, key, id)
    .run();
  if (meta.changes > 0) return "saved";
  return (await categoryExists(db, id)) ? "repeated" : "missing";
}

/**
 * Deja una en ese puesto, desde 0. Recibe el puesto y no «subir» o «bajar»:
 * así un envío repetido no la mueve dos veces.
 */
export async function moveCategory(
  db: D1Database,
  { id, place }: { id: number; place: number },
): Promise<Exclude<CategoryChange, "repeated">> {
  const ids = (await listCategories(db)).map((category) => category.id);
  if (!ids.includes(id)) return "missing";
  const others = ids.filter((other) => other !== id);
  const order = [...others.slice(0, place), id, ...others.slice(place)];
  await db
    .prepare(
      `UPDATE categories SET position = o.key FROM json_each(?) o
       WHERE o.value = categories.id`,
    )
    .bind(JSON.stringify(order))
    .run();
  return "saved";
}

/**
 * Elimina una categoría sin productos. Devuelve cuántos tiene: con alguno, no
 * se elimina. Si ya no existía, vale como eliminada.
 */
export async function deleteCategory(
  db: D1Database,
  id: number,
): Promise<number> {
  const [, counted] = await db.batch<{ productCount: number }>([
    db
      .prepare(
        `DELETE FROM categories WHERE id = ?
         AND NOT EXISTS (SELECT 1 FROM products WHERE category_id = ?)`,
      )
      .bind(id, id),
    db
      .prepare(
        "SELECT COUNT(*) AS productCount FROM products WHERE category_id = ?",
      )
      .bind(id),
  ]);
  return counted?.results[0]?.productCount ?? 0;
}
