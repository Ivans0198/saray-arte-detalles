import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  listAllProducts,
  listStoreProducts,
} from "../../app/lib/products.server";
import { createTestDb } from "../support/test-db";

let db: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestDb());
});
afterEach(() => dispose());

async function insert(
  slug: string,
  price: number,
  discount: number | null,
  visible = 1,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO products (slug, name, place, category_id, price, discount_price, visible)
       VALUES (?, ?, 'Medellín', 1, ?, ?, ?)`,
    )
    .bind(slug, slug, price, discount, visible)
    .run();
  await db
    .prepare(
      `INSERT INTO product_photos (product_id, path, position)
       SELECT id, '/fotos/x.jpg', 0 FROM products WHERE slug = ?`,
    )
    .bind(slug)
    .run();
}

describe("products", () => {
  it("returns an empty list when there are no products", async () => {
    expect(await listStoreProducts(db)).toEqual([]);
  });

  it("gives the store the price and the discount price", async () => {
    await insert("iman", 18000, 15000);
    expect(await listStoreProducts(db)).toMatchObject([
      { slug: "iman", price: 18000, discountPrice: 15000 },
    ]);
  });

  it("hides from the store what the admin still sees", async () => {
    await insert("oculto", 12000, null, 0);
    expect(await listStoreProducts(db)).toEqual([]);
    expect(await listAllProducts(db)).toMatchObject([
      { slug: "oculto", visible: false },
    ]);
  });

  it("refuses a discount that is not lower than the price", async () => {
    await expect(insert("mal", 12000, 12000)).rejects.toThrow(/CHECK/);
  });
});
