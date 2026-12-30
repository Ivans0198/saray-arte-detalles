import { type PhotoRow, listPhotos } from "./product-photos.server";
import { MAX_TOP_PRODUCTS, type ProductValues } from "./product-rules";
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
  "is_weekly",
  "is_top",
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
    values.isWeekly ? 1 : 0,
    values.isTop ? 1 : 0,
  ];
}

type Flag = "isWeekly" | "isTop";
type EditableRow = Omit<EditableProduct, "isVisible" | Flag> &
  Record<"visible" | Flag, number>;

export async function findProductToEdit(
  db: D1Database,
  id: number,
): Promise<EditableProduct | null> {
  const row = await db
    .prepare(
      `SELECT id, version, name, description, material, size, place,
              category_id AS categoryId, availability, badge, price,
              discount_price AS discountPrice, visible,
              is_weekly AS isWeekly, is_top AS isTop
       FROM products WHERE id = ?`,
    )
    .bind(id)
    .first<EditableRow>();
  if (!row) return null;
  const { visible, isWeekly, isTop, ...product } = row;
  return {
    ...product,
    isVisible: visible === 1,
    isWeekly: isWeekly === 1,
    isTop: isTop === 1,
  };
}

/** Qué producto se cambia: una condición sobre `p` y sus valores. */
interface ProductMatch {
  where: string;
  values: (string | number)[];
}

/** Con qué se reconoce al producto que se guarda, aunque todavía no exista. */
interface ProductKey {
  column: "id" | "submission_id";
  value: string | number;
}

/** El producto no va entre los más pedidos, o todavía hay lugar para él. */
function hasTopRoom(
  { isTop }: ProductValues,
  { column, value }: ProductKey,
): ProductMatch {
  return {
    where: `(? = 0 OR (SELECT count(*) FROM products o
      WHERE o.is_top = 1 AND o.${column} IS NOT ?) < ${MAX_TOP_PRODUCTS})`,
    values: [isTop ? 1 : 0, value],
  };
}

/**
 * Quita la pieza de la semana anterior, si se cumple la condición. Sube su
 * versión: una pestaña vieja no la vuelve a marcar sin ver el cambio.
 */
function replaceWeekly(
  db: D1Database,
  { isWeekly }: ProductValues,
  { key, condition }: { key: ProductKey; condition: ProductMatch },
): D1PreparedStatement[] {
  if (!isWeekly) return [];
  return [
    db
      .prepare(
        `UPDATE products SET is_weekly = 0, version = version + 1
         WHERE is_weekly = 1 AND ${key.column} IS NOT ? AND ${condition.where}`,
      )
      .bind(key.value, ...condition.values),
  ];
}

/** Por qué no cabe entre los más pedidos, con los que ya están, o null. */
export async function findTopError(
  db: D1Database,
  { isTop }: ProductValues,
  id: number | null = null,
): Promise<string | null> {
  if (!isTop) return null;
  const { results } = await db
    .prepare(
      "SELECT name FROM products WHERE is_top = 1 AND id IS NOT ? ORDER BY id",
    )
    .bind(id)
    .all<{ name: string }>();
  if (results.length < MAX_TOP_PRODUCTS) return null;
  const names = new Intl.ListFormat("es").format(
    results.map(({ name }) => name),
  );
  return `Ya hay cuatro: ${names}. Quita uno de esos primero.`;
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
  room: ProductMatch,
): Promise<boolean> {
  const { meta } = await db
    .prepare(`${SET_COLUMNS} WHERE submission_id = ? AND ${room.where}`)
    .bind(...toRow(values), submissionId, ...room.values)
    .run();
  return meta.changes > 0;
}

/**
 * Crea un producto oculto. El mismo envío, repetido, crea uno solo y deja los
 * últimos valores: la primera respuesta pudo perderse y corregirse el precio.
 * Devuelve false si no cabe entre los más pedidos: entonces no guarda nada.
 */
export async function createProduct(
  db: D1Database,
  values: ProductToSave,
  submissionId: string,
): Promise<boolean> {
  const key: ProductKey = { column: "submission_id", value: submissionId };
  const room = hasTopRoom(values, key);
  const insert = `INSERT INTO products (slug, submission_id, ${COLUMNS.join(", ")})
    SELECT ?, ?, ${COLUMNS.map(() => "?").join(", ")} WHERE ${room.where}
    ON CONFLICT DO NOTHING`;
  const { photos } = values;
  const sent = {
    where: `p.submission_id = ? AND ${room.where}${canStayWithout(photos)}`,
    values: [submissionId, ...room.values],
  };
  for (let attempt = 1; attempt <= CREATE_ATTEMPTS; attempt += 1) {
    const slug = await freeSlug(db, values.name);
    // Antes la pieza de la semana: dos a la vez no caben.
    const before = replaceWeekly(db, values, { key, condition: room });
    const results = await db.batch([
      ...before,
      db
        .prepare(insert)
        .bind(slug, submissionId, ...toRow(values), ...room.values),
      ...replacePhotos(db, sent, photos),
    ]);
    if ((results[before.length]?.meta.changes ?? 0) > 0) return true;
    if (await repeatCreation(db, values, submissionId, room)) return true;
    if ((await findTopError(db, values)) !== null) return false;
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
 * También si se quedaría sin fotos y se ve en la tienda, o si no cabe entre los
 * más pedidos.
 */
export async function updateProduct(
  db: D1Database,
  { id, version }: Pick<EditableProduct, "id" | "version">,
  values: ProductToSave,
): Promise<boolean> {
  const { photos } = values;
  const key: ProductKey = { column: "id", value: id };
  const room = hasTopRoom(values, key);
  const match: ProductMatch = {
    where: `p.id = ? AND p.version = ? AND ${room.where}${canStayWithout(photos)}`,
    values: [id, version, ...room.values],
  };
  const { where, values: ids } = match;
  const isThere = `EXISTS (SELECT 1 FROM products p WHERE ${where})`;
  // Las fotos primero: al subir la versión, la condición ya no se cumple.
  const results = await db.batch([
    ...replacePhotos(db, match, photos),
    ...replaceWeekly(db, values, {
      key,
      condition: { where: isThere, values: ids },
    }),
    db
      .prepare(
        `${SET_COLUMNS} WHERE id IN (SELECT p.id FROM products p WHERE ${where})`,
      )
      .bind(...toRow(values), ...ids),
  ]);
  const isSaved = (results.at(-1)?.meta.changes ?? 0) > 0;
  return isSaved || (await isAlreadySaved(db, id, values));
}
