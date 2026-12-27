import { MAX_PHOTOS, MAX_PHOTO_BYTES, photoKindOf } from "./photo-rules";

export interface SavedPhoto {
  id: number;
  /** `/fotos/…` si es de la app, o `/media/…` si está en R2. */
  path: string;
}

/** Una foto por guardar. Sin id cuando es nueva. */
export interface PhotoRow {
  id: number | null;
  path: string;
}

interface NewPhoto {
  /** Su nombre en R2. */
  key: string;
  type: string;
  file: File;
}

export type PhotoEntry = Pick<SavedPhoto, "id"> | NewPhoto;

export type PhotoChanges =
  /** `entries` nulo: el formulario no cambió las fotos. */
  { ok: true; entries: PhotoEntry[] | null } | { ok: false; error: string };

export interface PhotoStore {
  db: D1Database;
  bucket: R2Bucket;
}

const MEDIA = "/media/";
const EXTENSIONS = { jpeg: "jpg", png: "png", webp: "webp" } as const;
const UUID_START =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\.)/;
const UNREADABLE = "Las fotos no llegaron bien. Vuelve a guardar.";

type OrderEntry = { id: number } | { file: number };

function isOrderEntry(value: unknown): value is OrderEntry {
  if (typeof value !== "object" || value === null) return false;
  const numbers = Object.values(value);
  return (
    ("id" in value || "file" in value) &&
    numbers.length === 1 &&
    Number.isInteger(numbers[0])
  );
}

function parseOrder(text: string): OrderEntry[] | null {
  try {
    const order: unknown = JSON.parse(text);
    if (!Array.isArray(order) || !order.every(isOrderEntry)) return null;
    const isRepeated =
      new Set(order.map((entry) => JSON.stringify(entry))).size < order.length;
    return isRepeated ? null : order;
  } catch {
    // Un texto que no es JSON vale lo mismo que un orden equivocado.
    return null;
  }
}

async function readNewPhoto(file: File): Promise<NewPhoto | string> {
  if (file.size > MAX_PHOTO_BYTES) return "Cada foto puede pesar hasta 10 MB.";
  const kind = await photoKindOf(file);
  if (kind === null || kind === "heic") {
    return "Las fotos tienen que ser JPG, PNG o WebP.";
  }
  // El navegador nombra cada foto: si repite el envío, llega con el mismo.
  const name = UUID_START.exec(file.name)?.[0] ?? crypto.randomUUID();
  return { key: `${name}.${EXTENSIONS[kind]}`, type: `image/${kind}`, file };
}

/** Lee y revisa las fotos del formulario: `photoOrder` y `photoFile`. */
export async function readPhotoChanges(form: FormData): Promise<PhotoChanges> {
  const text = form.get("photoOrder");
  if (typeof text !== "string") return { ok: true, entries: null };
  const order = parseOrder(text);
  if (!order) return { ok: false, error: UNREADABLE };
  if (order.length > MAX_PHOTOS) {
    return { ok: false, error: `Caben hasta ${MAX_PHOTOS} fotos.` };
  }
  const files = form.getAll("photoFile");
  const entries: PhotoEntry[] = [];
  for (const entry of order) {
    if ("id" in entry) {
      entries.push(entry);
      continue;
    }
    const file = files[entry.file];
    if (!(file instanceof File)) return { ok: false, error: UNREADABLE };
    const photo = await readNewPhoto(file);
    if (typeof photo === "string") return { ok: false, error: photo };
    entries.push(photo);
  }
  return { ok: true, entries };
}

/** Las fotos de un producto, en orden. Sin producto, ninguna. */
export async function listPhotos(
  db: D1Database,
  product: { id: number } | { submissionId: string },
): Promise<SavedPhoto[]> {
  const [column, value] =
    "id" in product
      ? ["id", product.id]
      : ["submission_id", product.submissionId];
  const { results } = await db
    .prepare(
      `SELECT f.id, f.path FROM product_photos f
       JOIN products p ON p.id = f.product_id
       WHERE p.${column} = ? ORDER BY f.position`,
    )
    .bind(value)
    .all<SavedPhoto>();
  return results;
}

/**
 * El puesto en el formulario, desde 1, de cada foto guardada que ya no existe:
 * se quitó en otro dispositivo, y su archivo también.
 */
export function findMissingPhotos(
  entries: PhotoEntry[] | null,
  current: SavedPhoto[],
): number[] {
  return (entries ?? []).flatMap((entry, index) =>
    "key" in entry || current.some(({ id }) => id === entry.id)
      ? []
      : [index + 1],
  );
}

/** Borra de R2 las que ya no usa ningún producto. Las de la app no se tocan. */
export async function deleteUnused(
  { db, bucket }: PhotoStore,
  paths: string[],
): Promise<void> {
  const uploaded = paths.filter((path) => path.startsWith(MEDIA));
  if (uploaded.length === 0) return;
  try {
    const { results } = await db
      .prepare(
        `SELECT value AS path FROM json_each(?)
         WHERE value NOT IN (SELECT path FROM product_photos)`,
      )
      .bind(JSON.stringify(uploaded))
      .all<{ path: string }>();
    const keys = results.map(({ path }) => path.slice(MEDIA.length));
    if (keys.length > 0) await bucket.delete(keys);
  } catch (error) {
    // Queda un archivo suelto: no es motivo para decir que no se guardó.
    console.error("No se borraron las fotos sin usar", error);
  }
}

async function upload(bucket: R2Bucket, added: NewPhoto[]): Promise<void> {
  const uploads = await Promise.allSettled(
    added.map(async ({ key, type, file }) =>
      bucket.put(key, await file.arrayBuffer(), {
        httpMetadata: { contentType: type },
      }),
    ),
  );
  // Espera a todas: una que siga en camino no se podría borrar.
  const failed = uploads.find(({ status }) => status === "rejected");
  if (failed?.status === "rejected") throw failed.reason;
}

/**
 * Sube las fotos nuevas y guarda. Al terminar, bien o mal, no quedan en R2 ni
 * las que se quitaron ni las que no se llegaron a guardar.
 */
export async function saveWithPhotos<T>(
  store: PhotoStore,
  { current, entries }: { current: SavedPhoto[]; entries: PhotoEntry[] | null },
  save: (photos: PhotoRow[] | undefined) => Promise<T>,
): Promise<T> {
  if (!entries) return save(undefined);
  const added = entries.filter((entry) => "key" in entry);
  const photos = entries.flatMap((entry): PhotoRow[] => {
    if ("key" in entry) return [{ id: null, path: MEDIA + entry.key }];
    // La que se quitó en otro dispositivo ya no tiene archivo.
    return current.filter(({ id }) => id === entry.id);
  });
  try {
    await upload(store.bucket, added);
    return await save(photos);
  } finally {
    await deleteUnused(store, [
      ...current.map(({ path }) => path),
      ...added.map(({ key }) => MEDIA + key),
    ]);
  }
}
