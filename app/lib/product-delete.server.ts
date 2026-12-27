import { type PhotoStore, deleteUnused } from "./product-photos.server";

/**
 * Elimina un producto con sus fotos. Devuelve si existía: pudo eliminarse
 * antes en otro dispositivo.
 */
export async function deleteProduct(
  store: PhotoStore,
  id: number,
): Promise<boolean> {
  // En un solo lote: una foto agregada en medio dejaría un archivo suelto.
  const [photos, deleted] = await store.db.batch<{ path: string }>([
    store.db
      .prepare("SELECT path FROM product_photos WHERE product_id = ?")
      .bind(id),
    store.db.prepare("DELETE FROM products WHERE id = ? RETURNING id").bind(id),
  ]);
  await deleteUnused(store, photos?.results.map(({ path }) => path) ?? []);
  return (deleted?.results.length ?? 0) > 0;
}
