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

  it("gives each product the current name of its category", async () => {
    await insert("iman", 12000, null);
    await db
      .prepare("UPDATE categories SET name = 'Imanes de nevera' WHERE id = 1")
      .run();
    expect(await listStoreProducts(db)).toMatchObject([
      { category: "Imanes de nevera", availability: "in_stock" },
    ]);
  });

  it("uses the photo in position 0, not the first one uploaded", async () => {
    await insert("iman", 12000, null);
    await db.batch([
      db.prepare("UPDATE product_photos SET position = 1"),
      db.prepare(
        "INSERT INTO product_photos (product_id, path, position) VALUES (1, '/media/nueva.jpg', 0)",
      ),
    ]);
    expect(await listStoreProducts(db)).toMatchObject([
      { photo: "/media/nueva.jpg" },
    ]);
    expect(await listAllProducts(db)).toHaveLength(1);
  });

  it("keeps a visible product without photos out of the store only", async () => {
    await insert("sin-foto", 12000, null);
    await db.prepare("DELETE FROM product_photos").run();
    expect(await listStoreProducts(db)).toEqual([]);
    expect(await listAllProducts(db)).toMatchObject([
      { slug: "sin-foto", visible: true, photo: null },
    ]);
  });

  it("puts the piece of the week first, then the top ones, then the newest", async () => {
    for (const slug of ["viejo", "pedido", "semana", "nuevo"]) {
      await insert(slug, 12000, null);
    }
    await db.batch([
      db.prepare("UPDATE products SET is_top = 1 WHERE slug = 'pedido'"),
      db.prepare("UPDATE products SET is_weekly = 1 WHERE slug = 'semana'"),
    ]);
    const products = await listStoreProducts(db);
    expect(products.map(({ slug }) => slug)).toEqual([
      "semana",
      "pedido",
      "nuevo",
      "viejo",
    ]);
  });

  it("refuses a discount that is not lower than the price", async () => {
    await expect(insert("mal", 12000, 12000)).rejects.toThrow(/CHECK/);
  });
});
