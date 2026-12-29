import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  findStoreProduct,
  listSuggestions,
} from "../../app/lib/product-detail.server";
import { createTestDb } from "../support/test-db";

interface NewProduct {
  slug: string;
  categoryId?: number;
  visible?: 0 | 1;
  photos?: string[];
}

describe("product detail", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;
  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
  });
  afterEach(() => dispose());

  async function insert({
    slug,
    categoryId = 1,
    visible = 1,
    photos = ["/fotos/x.jpg"],
  }: NewProduct): Promise<void> {
    await db
      .prepare(
        `INSERT INTO products (slug, name, description, material, size, place, category_id, price, discount_price, visible)
         VALUES (?, ?, 'Pintado', 'Barro', '10 cm', 'Guatapé', ?, 18000, 15000, ?)`,
      )
      .bind(slug, slug, categoryId, visible)
      .run();
    for (const [position, path] of photos.entries()) {
      await db
        .prepare(
          `INSERT INTO product_photos (product_id, path, position)
           SELECT id, ?, ? FROM products WHERE slug = ?`,
        )
        .bind(path, position, slug)
        .run();
    }
  }

  async function suggestionsFor(slug: string): Promise<string[]> {
    const product = await findStoreProduct(db, slug);
    if (product === null) throw new Error(`No está ${slug}`);
    return (await listSuggestions(db, product)).map((other) => other.slug);
  }

  it("returns the whole product with its photos in order", async () => {
    await insert({ slug: "taza", photos: ["/a.jpg", "/b.jpg", "/c.jpg"] });
    await db.batch([
      db.prepare("UPDATE product_photos SET position = 7 WHERE position = 0"),
      db.prepare("UPDATE product_photos SET position = 0 WHERE position = 2"),
    ]);
    expect(await findStoreProduct(db, "taza")).toMatchObject({
      name: "taza",
      description: "Pintado",
      material: "Barro",
      size: "10 cm",
      place: "Guatapé",
      category: "Imanes",
      price: 18000,
      discountPrice: 15000,
      availability: "in_stock",
      photo: "/c.jpg",
      photos: ["/c.jpg", "/b.jpg", "/a.jpg"],
    });
  });

  it.each([
    ["hidden", { slug: "taza", visible: 0 as const }],
    ["without photos", { slug: "taza", photos: [] }],
    ["with another address", { slug: "otra" }],
  ])("does not find a product %s", async (_case, product) => {
    await insert(product);
    expect(await findStoreProduct(db, "taza")).toBeNull();
  });

  it("suggests up to three, first the ones of its category", async () => {
    await insert({ slug: "otra-1", categoryId: 2 });
    await insert({ slug: "otra-2", categoryId: 2 });
    await insert({ slug: "taza" });
    await insert({ slug: "misma-1" });
    await insert({ slug: "misma-2" });
    expect(await suggestionsFor("taza")).toEqual([
      "misma-1",
      "misma-2",
      "otra-1",
    ]);
  });

  it("never suggests itself, a hidden one or one without photos", async () => {
    await insert({ slug: "taza" });
    await insert({ slug: "oculta", visible: 0 });
    await insert({ slug: "sin-foto", photos: [] });
    expect(await suggestionsFor("taza")).toEqual([]);
  });
});
