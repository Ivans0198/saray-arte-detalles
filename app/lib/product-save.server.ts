import { type PhotoRow, listPhotos } from "./product-photos.server";
import type { ProductValues } from "./product-rules";
import { uniqueSlug } from "./text";

export interface EditableProduct extends ProductValues {
  id: number;
  /** Sube en cada guardado: con otra versión, el producto cambió mientras tanto. */
  version: number;
  isVisible: boolean;
}

/** Los datos y las fotos de un guardado. Sin `photos`, quedan como están. */
export interface ProductToSave extends ProductValues {
  photos?: PhotoRow[] | undefined;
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

export async function findProductToEdit(
  db: D1Database,
  id: number,
): Promise<EditableProduct | null> {
  const row = await db
    .prepare(
      `SELECT id, version, name, description, material, size, place,
              category_id AS categoryId, availability, badge, price,
              discount_price AS discountPrice, visible
       FROM products WHERE id = ?`,
    )
    .bind(id)
    .first<Omit<EditableProduct, "isVisible"> & { visible: number }>();
  if (!row) return null;
  const { visible, ...product } = row;
  return { ...product, isVisible: visible === 1 };
}

/** Qué producto se cambia: una condición sobre `p` y sus valores. */
interface ProductMatch {
  where: string;
  values: (string | number)[];
}

/** Sin fotos solo puede quedar un producto oculto. */
function canStayWithout(photos: PhotoRow[] | undefined): string {
  return photos?.length === 0 ? " AND p.visible = 0" : "";
}

/** Deja al producto solo con esas fotos, en ese orden. */
function replacePhotos(
  db: D1Database,
  { where, values }: ProductMatch,
  photos: PhotoRow[] | undefined,
): D1PreparedStatement[] {
  if (!photos) return [];
  return [
    db
      .prepare(
        `DELETE FROM product_photos
         WHERE product_id IN (SELECT p.id FROM products p WHERE ${where})`,
      )
      .bind(...values),
    // Cada foto conserva su id: un envío repetido la vuelve a nombrar.
    db
      .prepare(
        `INSERT INTO product_photos (id, product_id, path, position)
         SELECT j.value ->> 'id', p.id, j.value ->> 'path', j.key
         FROM json_each(?) j, products p WHERE ${where}`,
      )
      .bind(JSON.stringify(photos), ...values),
  ];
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
  values: ProductToSave,
  submissionId: string,
): Promise<void> {
  const insert = `INSERT INTO products (slug, submission_id, ${COLUMNS.join(", ")})
    VALUES (?, ?, ${COLUMNS.map(() => "?").join(", ")}) ON CONFLICT DO NOTHING`;
  const { photos } = values;
  const sent = {
    where: `p.submission_id = ?${canStayWithout(photos)}`,
    values: [submissionId],
  };
  for (let attempt = 1; attempt <= CREATE_ATTEMPTS; attempt += 1) {
    const slug = await freeSlug(db, values.name);
    const [created] = await db.batch([
      db.prepare(insert).bind(slug, submissionId, ...toRow(values)),
      ...replacePhotos(db, sent, photos),
    ]);
    if (created && created.meta.changes > 0) return;
    if (await repeatCreation(db, values, submissionId)) return;
  }
  throw new Error("No quedó una dirección libre para el producto");
}

async function isAlreadySaved(
  db: D1Database,
  id: number,
  values: ProductToSave,
): Promise<boolean> {
  const saved = await findProductToEdit(db, id);
  if (!saved) return false;
  const row = toRow(saved);
  if (!toRow(values).every((value, index) => value === row[index]))
    return false;
  if (!values.photos) return true;
  const paths = (await listPhotos(db, { id })).map(({ path }) => path);
  return (
    paths.length === values.photos.length &&
    values.photos.every(({ path }, index) => path === paths[index])
  );
}

/**
 * Guarda los cambios. Devuelve false si el producto ya no está en esa versión,
 * salvo que ya tenga esos valores: es el mismo envío, con la respuesta perdida.
 * También si se quedaría sin fotos y se ve en la tienda.
 */
export async function updateProduct(
  db: D1Database,
  { id, version }: Pick<EditableProduct, "id" | "version">,
  values: ProductToSave,
): Promise<boolean> {
  const { photos } = values;
  const { where, values: ids }: ProductMatch = {
    where: `p.id = ? AND p.version = ?${canStayWithout(photos)}`,
    values: [id, version],
  };
  // Las fotos primero: al subir la versión, la condición ya no se cumple.
  const results = await db.batch([
    ...replacePhotos(db, { where, values: ids }, photos),
    db
      .prepare(
        `${SET_COLUMNS} WHERE id IN (SELECT p.id FROM products p WHERE ${where})`,
      )
      .bind(...toRow(values), ...ids),
  ]);
  const isSaved = (results.at(-1)?.meta.changes ?? 0) > 0;
  return isSaved || (await isAlreadySaved(db, id, values));
}
