import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_PHOTO_BYTES, photoKind } from "../../app/lib/photo-rules";
import {
  findMissingPhotos,
  listPhotos,
  readPhotoChanges,
  saveWithPhotos,
} from "../../app/lib/product-photos.server";
import type { ProductValues } from "../../app/lib/product-rules";
import {
  createProduct,
  updateProduct,
} from "../../app/lib/product-save.server";
import { listAllProducts } from "../../app/lib/products.server";
import { BROKEN_HEIC, createPng } from "../support/photo-file";
import { createTestDb } from "../support/test-db";

const MUG: ProductValues = {
  name: "Pocillo de prueba",
  description: "",
  material: "",
  size: "",
  place: "Guatapé",
  categoryId: 3,
  availability: "in_stock",
  badge: null,
  price: 18000,
  discountPrice: null,
  isWeekly: false,
  isTop: false,
};
const JPEG = Buffer.from("ffd8ffe000104a464946", "hex");
const WEBP = Buffer.from("RIFF\0\0\0\0WEBPVP8 ", "latin1");
const PNG = createPng([1, 1], [255, 0, 0]);
const NAME_A = "11111111-1111-4111-8111-111111111111.jpg";
const NAME_B = "22222222-2222-4222-8222-222222222222.jpg";

function form(order: unknown, files: File[] = []): FormData {
  const data = new FormData();
  data.set("photoOrder", JSON.stringify(order));
  for (const file of files) data.append("photoFile", file);
  return data;
}
const jpeg = (name: string) => new File([JPEG], name);

describe("photoKind", () => {
  it("knows a photo by its first bytes, not by its name", () => {
    expect(photoKind(JPEG)).toBe("jpeg");
    expect(photoKind(PNG)).toBe("png");
    expect(photoKind(WEBP)).toBe("webp");
    expect(photoKind(BROKEN_HEIC)).toBe("heic");
    expect(photoKind(Buffer.from("GIF89a"))).toBeNull();
    expect(photoKind(Buffer.from("<svg></svg>"))).toBeNull();
    expect(photoKind(Buffer.alloc(0))).toBeNull();
  });
});

describe("readPhotoChanges", () => {
  it("changes nothing when the form brings no order", async () => {
    expect(await readPhotoChanges(new FormData())).toEqual({
      ok: true,
      entries: null,
    });
  });

  it("reads saved and new photos in order", async () => {
    const read = await readPhotoChanges(
      form(
        [{ file: 1 }, { id: 12 }, { file: 0 }],
        [jpeg(NAME_A), jpeg(NAME_B)],
      ),
    );
    expect(read).toMatchObject({
      ok: true,
      entries: [{ key: NAME_B }, { id: 12 }, { key: NAME_A }],
    });
  });

  it("gives its own name to a photo that arrives with a strange one", async () => {
    const read = await readPhotoChanges(
      form([{ file: 0 }], [jpeg("../otra.jpg")]),
    );
    expect(read).toMatchObject({
      ok: true,
      entries: [{ key: expect.stringMatching(/^[0-9a-f-]{36}\.jpg$/) }],
    });
  });

  it.each([
    [
      "a file that is not a photo",
      new File(["hola"], NAME_A),
      /JPG, PNG o WebP/,
    ],
    ["a HEIC photo", new File([BROKEN_HEIC], NAME_A), /JPG, PNG o WebP/],
    [
      "a photo over 10 MB",
      new File([JPEG, Buffer.alloc(MAX_PHOTO_BYTES)], NAME_A),
      /10 MB/,
    ],
  ])("refuses %s", async (_, file, reason) => {
    expect(await readPhotoChanges(form([{ file: 0 }], [file]))).toEqual({
      ok: false,
      error: expect.stringMatching(reason),
    });
  });

  it("refuses more than 8 photos", async () => {
    const ids = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ id: index + 1 }));
    expect(await readPhotoChanges(form(ids(8)))).toMatchObject({ ok: true });
    expect(await readPhotoChanges(form(ids(9)))).toEqual({
      ok: false,
      error: expect.stringContaining("8 fotos"),
    });
  });

  it.each([
    ["text that is not a list", "x"],
    ["an unknown entry", [{ otro: 1 }]],
    ["a file that did not arrive", [{ file: 0 }]],
    ["the same photo twice", [{ id: 1 }, { id: 1 }]],
  ])("refuses %s", async (_, order) => {
    expect(await readPhotoChanges(form(order))).toMatchObject({ ok: false });
  });
});

describe("findMissingPhotos", () => {
  const current = [{ id: 7, path: "/fotos/a.jpg" }];

  it("says the place of each saved photo that no longer exists", async () => {
    const read = await readPhotoChanges(
      form([{ id: 5 }, { id: 7 }, { file: 0 }, { id: 6 }], [jpeg(NAME_A)]),
    );
    const entries = read.ok ? read.entries : null;
    expect(findMissingPhotos(entries, current)).toEqual([1, 4]);
  });

  it("finds none when the photos did not change", () => {
    expect(findMissingPhotos(null, current)).toEqual([]);
  });
});

describe("saving photos", () => {
  let db: D1Database;
  let bucket: R2Bucket;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    const storage = await createTestDb();
    ({ db, dispose } = storage);
    bucket = storage.photos;
  });
  afterEach(() => dispose());

  const stored = async () =>
    (await bucket.list()).objects.map(({ key }) => key).sort();
  const paths = async (id: number) =>
    (await listPhotos(db, { id })).map(({ path }) => path);

  async function entriesOf(data: FormData) {
    const read = await readPhotoChanges(data);
    if (!read.ok) throw new Error(read.error);
    return read.entries;
  }

  async function create(data: FormData, submissionId = "envio-1") {
    const current = await listPhotos(db, { submissionId });
    await saveWithPhotos(
      { db, bucket },
      { current, entries: await entriesOf(data) },
      (photos) => createProduct(db, { ...MUG, photos }, submissionId),
    );
    const [product] = await listAllProducts(db);
    if (!product) throw new Error("no se creó el producto");
    return product.id;
  }

  async function update(
    product: { id: number; version: number },
    data: FormData,
    values = MUG,
  ) {
    const current = await listPhotos(db, product);
    return saveWithPhotos(
      { db, bucket },
      { current, entries: await entriesOf(data) },
      (photos) => updateProduct(db, product, { ...values, photos }),
    );
  }

  const twoPhotos = () =>
    form([{ file: 0 }, { file: 1 }], [jpeg(NAME_A), jpeg(NAME_B)]);

  it("creates a product with its photos in order", async () => {
    const id = await create(twoPhotos());
    expect(await paths(id)).toEqual([`/media/${NAME_A}`, `/media/${NAME_B}`]);
    expect(await stored()).toEqual([NAME_A, NAME_B]);
    const saved = await bucket.get(NAME_A);
    expect(saved?.httpMetadata?.contentType).toBe("image/jpeg");
  });

  it("creates one product when the same form arrives twice", async () => {
    await create(twoPhotos());
    const id = await create(twoPhotos());
    expect(await listAllProducts(db)).toHaveLength(1);
    expect(await paths(id)).toHaveLength(2);
  });

  it("deletes the photo that a repeated form no longer brings", async () => {
    await create(twoPhotos());
    const id = await create(form([{ file: 0 }], [jpeg(NAME_B)]));
    expect(await paths(id)).toEqual([`/media/${NAME_B}`]);
    expect(await stored()).toEqual([NAME_B]);
  });

  it("does not leave a visible product without photos when repeated", async () => {
    const id = await create(twoPhotos());
    await db.prepare("UPDATE products SET visible = 1").run();
    await create(form([]));
    expect(await paths(id)).toHaveLength(2);
    expect(await stored()).toHaveLength(2);
  });

  it("changes the order and keeps the files", async () => {
    const id = await create(twoPhotos());
    const [first, second] = await listPhotos(db, { id });
    const order = form([{ id: second?.id }, { id: first?.id }]);
    expect(await update({ id, version: 1 }, order)).toBe(true);
    expect(await listPhotos(db, { id })).toEqual([second, first]);
    expect(await stored()).toHaveLength(2);
  });

  it("deletes the file of a removed photo", async () => {
    const id = await create(twoPhotos());
    const [, second] = await listPhotos(db, { id });
    await update({ id, version: 1 }, form([{ id: second?.id }]));
    expect(await paths(id)).toEqual([`/media/${NAME_B}`]);
    expect(await stored()).toEqual([NAME_B]);
  });

  it("leaves the photos alone when the form does not change them", async () => {
    const id = await create(twoPhotos());
    await update({ id, version: 1 }, new FormData(), { ...MUG, price: 1000 });
    expect(await paths(id)).toHaveLength(2);
    expect(await stored()).toHaveLength(2);
  });

  it("refuses to remove the last photo of a visible product", async () => {
    const id = await create(twoPhotos());
    await db.prepare("UPDATE products SET visible = 1").run();
    expect(await update({ id, version: 1 }, form([]))).toBe(false);
    expect(await stored()).toHaveLength(2);

    await db.prepare("UPDATE products SET visible = 0").run();
    expect(await update({ id, version: 1 }, form([]))).toBe(true);
    expect(await stored()).toEqual([]);
  });

  it("changes nothing and leaves no files when the product changed elsewhere", async () => {
    const id = await create(form([{ file: 0 }], [jpeg(NAME_A)]));
    await db.prepare("UPDATE products SET version = 2").run();
    const added = form([{ file: 0 }], [jpeg(NAME_B)]);
    expect(await update({ id, version: 1 }, added)).toBe(false);
    expect(await paths(id)).toEqual([`/media/${NAME_A}`]);
    expect(await stored()).toEqual([NAME_A]);
  });

  it("accepts the same change twice: the first answer was lost", async () => {
    const id = await create(form([{ file: 0 }], [jpeg(NAME_A)]));
    const [first] = await listPhotos(db, { id });
    const added = () => form([{ file: 0 }, { id: first?.id }], [jpeg(NAME_B)]);
    expect(await update({ id, version: 1 }, added())).toBe(true);
    expect(await update({ id, version: 1 }, added())).toBe(true);
    expect(await paths(id)).toEqual([`/media/${NAME_B}`, `/media/${NAME_A}`]);
  });

  it("leaves no loose files when saving fails", async () => {
    const entries = await entriesOf(twoPhotos());
    const failing = saveWithPhotos(
      { db, bucket },
      { current: [], entries },
      () => Promise.reject(new Error("sin base de datos")),
    );
    await expect(failing).rejects.toThrow("sin base de datos");
    expect(await stored()).toEqual([]);
  });

  it("never deletes a file that another product uses", async () => {
    const id = await create(form([{ file: 0 }], [jpeg(NAME_A)]));
    await createProduct(
      db,
      { ...MUG, photos: [{ id: null, path: `/media/${NAME_A}` }] },
      "envio-2",
    );
    await update({ id, version: 1 }, form([]));
    expect(await stored()).toEqual([NAME_A]);
  });
});
