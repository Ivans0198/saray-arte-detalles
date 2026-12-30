import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { deleteProduct } from "../../app/lib/product-delete.server";
import type { ProductValues } from "../../app/lib/product-rules";
import { createProduct } from "../../app/lib/product-save.server";
import { listAllProducts } from "../../app/lib/products.server";
import { createTestDb } from "../support/test-db";

const PLATE: ProductValues = {
  name: "Plato de prueba",
  description: "",
  material: "",
  size: "",
  place: "Guatapé",
  categoryId: 4,
  availability: "in_stock",
  badge: null,
  price: 18000,
  discountPrice: null,
  isWeekly: false,
  isTop: false,
};
const APP_PHOTO = "/fotos/iman-chiva.jpg";

describe("deleteProduct", () => {
  let db: D1Database;
  let bucket: R2Bucket;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    const storage = await createTestDb();
    ({ db, dispose } = storage);
    bucket = storage.photos;
  });
  afterEach(() => dispose());

  /** Crea un producto con esas fotos. Las de R2 también se guardan ahí. */
  async function create(submissionId: string, paths: string[]) {
    for (const path of paths) {
      if (path.startsWith("/media/")) await bucket.put(path.slice(7), "foto");
    }
    const photos = paths.map((path) => ({ id: null, path }));
    await createProduct(db, { ...PLATE, photos }, submissionId);
    const created = await db
      .prepare("SELECT id FROM products WHERE submission_id = ?")
      .bind(submissionId)
      .first<{ id: number }>();
    if (!created) throw new Error("no se creó el producto");
    return created.id;
  }
  const stored = async () =>
    (await bucket.list()).objects.map(({ key }) => key).sort();
  const countPhotos = () =>
    db.prepare("SELECT COUNT(*) AS n FROM product_photos").first<number>("n");

  it("deletes the product, its photos and their files", async () => {
    const id = await create("envio-1", ["/media/a.jpg", "/media/b.jpg"]);
    expect(await deleteProduct({ db, bucket }, id)).toBe(true);
    expect(await listAllProducts(db)).toEqual([]);
    expect(await countPhotos()).toBe(0);
    expect(await stored()).toEqual([]);
  });

  it("leaves the other products and their photos alone", async () => {
    const id = await create("envio-1", ["/media/a.jpg", APP_PHOTO]);
    const other = await create("envio-2", ["/media/b.jpg", APP_PHOTO]);
    await deleteProduct({ db, bucket }, id);
    expect((await listAllProducts(db)).map((p) => p.id)).toEqual([other]);
    expect(await countPhotos()).toBe(2);
    expect(await stored()).toEqual(["b.jpg"]);
  });

  it("does not ask R2 to delete the photos of the app", async () => {
    const id = await create("envio-1", [APP_PHOTO]);
    // Un archivo que se llama como quedaría esa ruta sin su carpeta.
    await bucket.put("iman-chiva.jpg", "otra");
    await deleteProduct({ db, bucket }, id);
    expect(await stored()).toEqual(["iman-chiva.jpg"]);
  });

  it("says when the product no longer exists", async () => {
    const id = await create("envio-1", []);
    await deleteProduct({ db, bucket }, id);
    expect(await deleteProduct({ db, bucket }, id)).toBe(false);
  });
});
