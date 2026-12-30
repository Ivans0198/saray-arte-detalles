import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createEmptyDb, runSqlFile } from "../support/test-db";

const EARLIER_MIGRATIONS = [
  "migrations/0001_productos_y_admin.sql",
  "migrations/0002_catalogo.sql",
  "migrations/0003_contacto.sql",
];
const HOME_MIGRATION = "migrations/0004_portada.sql";
const EXAMPLE_SEED = "seeds/ejemplo.sql";
const CURRENT_PRODUCTS = "tests/support/productos-antes-de-0002.sql";
const WEEKLY = "imanes-guitarra-medellin";
const TOP = [
  "imanes-guitarra-medellin",
  "iman-chiva",
  "pocillo-comuna-13",
  "taza-con-plato-medellin",
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeEach(async () => {
  ({ db, dispose } = await createEmptyDb());
});
afterEach(() => dispose());

async function rows(sql: string): Promise<Record<string, unknown>[]> {
  return (await db.prepare(sql).all()).results;
}

async function slugs(where: string): Promise<unknown[]> {
  const found = await rows(
    `SELECT slug FROM products WHERE ${where} ORDER BY id`,
  );
  return found.map(({ slug }) => slug);
}

describe("home migration over the published data", () => {
  beforeEach(async () => {
    const [first, ...others] = EARLIER_MIGRATIONS;
    await runSqlFile(db, first!);
    await runSqlFile(db, CURRENT_PRODUCTS);
    for (const file of others) await runSqlFile(db, file);
  });

  it.each([
    ["products", "products"],
    ["photos", "product_photos"],
    ["contact", "store_contact"],
  ])("keeps the %s", async (_name, table) => {
    await db
      .prepare("UPDATE store_contact SET whatsapp = '573001234567'")
      .run();
    const before = await rows(`SELECT * FROM ${table}`);

    await runSqlFile(db, HOME_MIGRATION);

    expect(before).not.toEqual([]);
    // Los productos ganan las dos columnas nuevas. Lo demás queda igual.
    expect(await rows(`SELECT * FROM ${table}`)).toMatchObject(before);
  });

  it("marks the piece of the week of the design", async () => {
    await runSqlFile(db, HOME_MIGRATION);
    expect(await slugs("is_weekly = 1")).toEqual([WEEKLY]);
  });

  it("marks the four top products of the design", async () => {
    await runSqlFile(db, HOME_MIGRATION);
    expect(await slugs("is_top = 1")).toEqual(TOP);
  });

  it("refuses a second piece of the week", async () => {
    await runSqlFile(db, HOME_MIGRATION);
    await expect(
      db.prepare("UPDATE products SET is_weekly = 1 WHERE id = 3").run(),
    ).rejects.toThrow(/UNIQUE/);
  });
});

describe("home migration without the products of the design", () => {
  beforeEach(async () => {
    for (const file of EARLIER_MIGRATIONS) await runSqlFile(db, file);
    await runSqlFile(db, HOME_MIGRATION);
  });

  it("highlights nothing", async () => {
    expect(await slugs("is_weekly = 1 OR is_top = 1")).toEqual([]);
  });

  it.each([1, 2])("refuses another row of texts with id %i", async (id) => {
    await expect(
      db
        .prepare(
          `INSERT INTO store_texts (id, welcome_title, welcome_tagline,
             welcome_body, about_title, about_body, about_closing)
           VALUES (?, 'a', 'a', 'a', 'a', 'a', 'a')`,
        )
        .bind(id)
        .run(),
    ).rejects.toThrow(/UNIQUE|CHECK/);
  });

  it("lets the example catalog bring its highlights", async () => {
    await runSqlFile(db, EXAMPLE_SEED);
    expect(await slugs("is_weekly = 1")).toEqual([WEEKLY]);
    expect(await slugs("is_top = 1")).toEqual(TOP);
  });

  it("keeps the chosen highlights when the example catalog loads again", async () => {
    await runSqlFile(db, EXAMPLE_SEED);
    await db.prepare("UPDATE products SET is_weekly = 0, is_top = 0").run();
    await db
      .prepare(
        "UPDATE products SET is_weekly = 1, is_top = 1 WHERE slug = 'iman-guacamaya'",
      )
      .run();

    await runSqlFile(db, EXAMPLE_SEED);

    expect(await slugs("is_weekly = 1 OR is_top = 1")).toEqual([
      "iman-guacamaya",
    ]);
  });
});
