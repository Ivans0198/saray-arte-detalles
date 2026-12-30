import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getHighlights } from "../../app/lib/highlights.server";
import { createTestDb, runSqlFile } from "../support/test-db";

const WEEKLY = "imanes-guitarra-medellin";

describe("home highlights", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;
  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
    await runSqlFile(db, "seeds/ejemplo.sql");
  });
  afterEach(() => dispose());

  function change(sql: string, slug: string) {
    return db.prepare(`${sql} WHERE slug = ?`).bind(slug).run();
  }

  function removePhotos(slug: string) {
    return db
      .prepare(
        `DELETE FROM product_photos
         WHERE product_id = (SELECT id FROM products WHERE slug = ?)`,
      )
      .bind(slug)
      .run();
  }

  it("brings the piece of the week as the store shows it", async () => {
    const { weekly } = await getHighlights(db);
    expect(weekly).toMatchObject({
      slug: WEEKLY,
      price: 45000,
      photo: "/fotos/imanes-guitarra-medellin.jpg",
      availability: "in_stock",
    });
  });

  it("brings the top products by id", async () => {
    const { top } = await getHighlights(db);
    expect(top.map(({ slug }) => slug)).toEqual([
      WEEKLY,
      "iman-chiva",
      "pocillo-comuna-13",
      "taza-con-plato-medellin",
    ]);
  });

  it.each([
    ["is hidden", () => change("UPDATE products SET visible = 0", WEEKLY)],
    ["has no photo", () => removePhotos(WEEKLY)],
    ["was deleted", () => change("DELETE FROM products", WEEKLY)],
  ])("leaves out a product that %s", async (_case, act) => {
    await act();
    const { weekly, top } = await getHighlights(db);
    expect(weekly).toBeNull();
    expect(top.map(({ slug }) => slug)).not.toContain(WEEKLY);
  });

  it("is empty when nothing is highlighted", async () => {
    await db.prepare("UPDATE products SET is_weekly = 0, is_top = 0").run();
    expect(await getHighlights(db)).toEqual({ weekly: null, top: [] });
  });
});
