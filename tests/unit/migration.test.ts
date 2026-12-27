import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createEmptyDb, createTestDb, runSqlFile } from "../support/test-db";

const FIRST_MIGRATION = "migrations/0001_productos_y_admin.sql";
const CATALOG_MIGRATION = "migrations/0002_catalogo.sql";
const OLD_PRODUCTS = "tests/support/productos-antes-de-0002.sql";
const EXAMPLE_SEED = "seeds/ejemplo.sql";
const CATEGORIES = [
  "Imanes",
  "Imanes de guitarra",
  "Tazas y pocillos",
  "Platos",
];

const CATALOG_QUERY = `
  SELECT p.id, p.slug, p.name, c.name AS category, p.place, p.price,
         p.discount_price, p.badge, f.path AS photo, p.visible
  FROM products p
  JOIN categories c ON c.id = p.category_id
  JOIN product_photos f ON f.product_id = p.id AND f.position = 0
  ORDER BY p.id`;

let db: D1Database;
let dispose: () => Promise<void>;
afterEach(() => dispose());

async function rows(sql: string): Promise<Record<string, unknown>[]> {
  return (await db.prepare(sql).all()).results;
}

describe("catalog migration over the current data", () => {
  beforeEach(async () => {
    ({ db, dispose } = await createEmptyDb());
    await runSqlFile(db, FIRST_MIGRATION);
    await runSqlFile(db, OLD_PRODUCTS);
  });

  it("keeps the 12 products with their price, discount, visibility and photo", async () => {
    await db.prepare("UPDATE products SET visible = 0 WHERE id = 3").run();
    const before = await rows(
      `SELECT id, slug, name, category, place, price, discount_price, badge,
              photo, visible FROM products ORDER BY id`,
    );

    await runSqlFile(db, CATALOG_MIGRATION);

    expect(before).toHaveLength(12);
    expect(await rows(CATALOG_QUERY)).toEqual(before);
  });

  it("starts every product in stock at version 1", async () => {
    await runSqlFile(db, CATALOG_MIGRATION);
    expect(
      await rows("SELECT DISTINCT availability, version FROM products"),
    ).toEqual([{ availability: "in_stock", version: 1 }]);
  });

  it("keeps the admin and their password", async () => {
    await db
      .prepare(
        "INSERT INTO admins (email, password_hash) VALUES ('a@example.test', 'hash')",
      )
      .run();
    await runSqlFile(db, CATALOG_MIGRATION);
    expect(await rows("SELECT * FROM admins")).toEqual([
      {
        id: 1,
        email: "a@example.test",
        password_hash: "hash",
        session_version: 1,
      },
    ]);
  });
});

describe("catalog tables", () => {
  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
  });

  function insertProduct(fields: Record<string, string | number | null> = {}) {
    const product = {
      slug: "iman",
      name: "Imán",
      place: "Medellín",
      category_id: 1,
      price: 12000,
      ...fields,
    };
    const columns = Object.keys(product);
    return db
      .prepare(
        `INSERT INTO products (${columns.join(", ")})
         VALUES (${columns.map(() => "?").join(", ")})`,
      )
      .bind(...Object.values(product))
      .run();
  }

  it("starts with the four categories in order", async () => {
    const found = await rows("SELECT name FROM categories ORDER BY position");
    expect(found.map(({ name }) => name)).toEqual(CATEGORIES);
  });

  it("creates a product hidden", async () => {
    await insertProduct();
    expect(await rows("SELECT visible FROM products")).toEqual([
      { visible: 0 },
    ]);
  });

  it("refuses to delete a category that has products", async () => {
    await insertProduct();
    await expect(
      db.prepare("DELETE FROM categories WHERE id = 1").run(),
    ).rejects.toThrow(/FOREIGN KEY/);
  });

  it("deletes a category without products", async () => {
    await db.prepare("DELETE FROM categories WHERE id = 1").run();
    expect(await rows("SELECT id FROM categories WHERE id = 1")).toEqual([]);
  });

  it.each([
    ["a discount equal to the price", { discount_price: 12000 }],
    ["a discount above the price", { discount_price: 12001 }],
    ["a discount of zero", { discount_price: 0 }],
    ["a price of zero", { price: 0 }],
    ["a price with decimals", { price: 12000.5 }],
    ["an empty name", { name: "" }],
    ["a name of 121 characters", { name: "a".repeat(121) }],
    ["a place outside the list", { place: "Bogotá" }],
    ["an availability outside the list", { availability: "soon" }],
    ["a badge outside the list", { badge: "Oferta" }],
  ])("refuses %s", async (_case, fields) => {
    await expect(insertProduct(fields)).rejects.toThrow(/CHECK/);
  });

  it("refuses a second product from the same submission", async () => {
    await insertProduct({ slug: "uno", submission_id: "envio" });
    await expect(
      insertProduct({ slug: "dos", submission_id: "envio" }),
    ).rejects.toThrow(/UNIQUE/);
  });

  it("deletes the photos with their product", async () => {
    await insertProduct();
    await db
      .prepare(
        "INSERT INTO product_photos (product_id, path, position) VALUES (1, '/fotos/x.jpg', 0)",
      )
      .run();
    await db.prepare("DELETE FROM products WHERE id = 1").run();
    expect(await rows("SELECT id FROM product_photos")).toEqual([]);
  });

  it("refuses a ninth photo", async () => {
    await insertProduct();
    await expect(
      db
        .prepare(
          "INSERT INTO product_photos (product_id, path, position) VALUES (1, '/fotos/x.jpg', 8)",
        )
        .run(),
    ).rejects.toThrow(/CHECK/);
  });

  it("loads the example catalog, twice without duplicates", async () => {
    await runSqlFile(db, EXAMPLE_SEED);
    await runSqlFile(db, EXAMPLE_SEED);
    const products = await rows(CATALOG_QUERY);
    expect(products).toHaveLength(12);
    expect(products.every(({ visible }) => visible === 1)).toBe(true);
    expect(products[4]).toMatchObject({
      slug: "iman-guatape-lago",
      category: "Imanes",
      price: 18000,
      discount_price: 15000,
      photo: "/fotos/iman-guatape-lago.jpg",
    });
  });
});
