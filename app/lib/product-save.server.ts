import type { ProductValues } from "./product-rules";
import { uniqueSlug } from "./text";

export interface EditableProduct extends ProductValues {
  id: number;
  /** Sube en cada guardado: con otra versión, el producto cambió mientras tanto. */
  version: number;
  photo: string | null;
}

const COLUMNS = [
  "name",
  "description",
  "material",
  "size",
  "place",
  "category_id",
  "availability",
  "badge",
  "price",
  "discount_price",
] as const;
// Cada intento repetido es porque otro producto tomó la misma dirección.
const CREATE_ATTEMPTS = 5;

/** Los valores en el mismo orden que COLUMNS. */
function toRow(values: ProductValues) {
  return [
    values.name,
    values.description,
    values.material,
    values.size,
    values.place,
    values.categoryId,
    values.availability,
    values.badge,
    values.price,
    values.discountPrice,
  ];
}

export function findProductToEdit(
  db: D1Database,
  id: number,
): Promise<EditableProduct | null> {
  return db
    .prepare(
      `SELECT p.id, p.version, p.name, p.description, p.material, p.size,
              p.place, p.category_id AS categoryId, p.availability, p.badge,
              p.price, p.discount_price AS discountPrice, f.path AS photo
       FROM products p
       LEFT JOIN product_photos f ON f.product_id = p.id AND f.position = 0
       WHERE p.id = ?`,
    )
    .bind(id)
    .first<EditableProduct>();
}

async function freeSlug(db: D1Database, name: string): Promise<string> {
  const { results } = await db
    .prepare("SELECT slug FROM products")
    .all<{ slug: string }>();
  return uniqueSlug(
    name,
    results.map(({ slug }) => slug),
  );
}

const SET_COLUMNS = `
  UPDATE products
  SET ${COLUMNS.map((column) => `${column} = ?`).join(", ")}, version = version + 1`;

/** Repite un envío que ya creó el producto. Devuelve false si no lo creó. */
async function repeatCreation(
  db: D1Database,
  values: ProductValues,
  submissionId: string,
): Promise<boolean> {
  const { meta } = await db
    .prepare(`${SET_COLUMNS} WHERE submission_id = ?`)
    .bind(...toRow(values), submissionId)
    .run();
  return meta.changes > 0;
}

/**
 * Crea un producto oculto. El mismo envío, repetido, crea uno solo y deja los
 * últimos valores: la primera respuesta pudo perderse y corregirse el precio.
 */
export async function createProduct(
  db: D1Database,
  values: ProductValues,
  submissionId: string,
): Promise<void> {
  const insert = `INSERT INTO products (slug, submission_id, ${COLUMNS.join(", ")})
    VALUES (?, ?, ${COLUMNS.map(() => "?").join(", ")}) ON CONFLICT DO NOTHING`;
  for (let attempt = 1; attempt <= CREATE_ATTEMPTS; attempt += 1) {
    const { meta } = await db
      .prepare(insert)
      .bind(await freeSlug(db, values.name), submissionId, ...toRow(values))
      .run();
    if (meta.changes > 0) return;
    if (await repeatCreation(db, values, submissionId)) return;
  }
  throw new Error("No quedó una dirección libre para el producto");
}

async function isAlreadySaved(
  db: D1Database,
  id: number,
  values: ProductValues,
): Promise<boolean> {
  const saved = await findProductToEdit(db, id);
  if (!saved) return false;
  const row = toRow(saved);
  return toRow(values).every((value, index) => value === row[index]);
}

/**
 * Guarda los cambios. Devuelve false si el producto ya no está en esa versión,
 * salvo que ya tenga esos valores: es el mismo envío, con la respuesta perdida.
 */
export async function updateProduct(
  db: D1Database,
  { id, version }: Pick<EditableProduct, "id" | "version">,
  values: ProductValues,
): Promise<boolean> {
  const { meta } = await db
    .prepare(`${SET_COLUMNS} WHERE id = ? AND version = ?`)
    .bind(...toRow(values), id, version)
    .run();
  return meta.changes > 0 || (await isAlreadySaved(db, id, values));
}
