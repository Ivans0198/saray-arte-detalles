import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getHomeCategories } from "../../app/lib/home-categories.server";
import { createTestDb, runSqlFile } from "../support/test-db";

describe("home categories", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;
  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
    await runSqlFile(db, "seeds/ejemplo.sql");
  });
  afterEach(() => dispose());

  const names = async () =>
    (await getHomeCategories(db)).map(({ name }) => name);

  it("follows the order of the panel", async () => {
    await db
      .prepare("UPDATE categories SET position = -1 WHERE name = 'Platos'")
      .run();
    expect(await names()).toEqual([
      "Platos",
      "Imanes",
      "Imanes de guitarra",
      "Tazas y pocillos",
    ]);
  });

  it("leaves out a category whose products are all hidden", async () => {
    await db
      .prepare("UPDATE products SET visible = 0 WHERE slug = ?")
      .bind("platos-decorativos")
      .run();
    expect(await names()).not.toContain("Platos");
  });

  it("uses the photo of its first product in the store", async () => {
    const guitars = (await getHomeCategories(db)).find(
      ({ name }) => name === "Imanes de guitarra",
    );
    expect(guitars?.photo).toBe("/fotos/imanes-guitarra-medellin.jpg");
  });

  it("changes the photo when that product is hidden", async () => {
    await db
      .prepare("UPDATE products SET visible = 0 WHERE slug = ?")
      .bind("imanes-guitarra-medellin")
      .run();
    const guitars = (await getHomeCategories(db)).find(
      ({ name }) => name === "Imanes de guitarra",
    );
    expect(guitars?.photo).toBe("/fotos/imanes-guitarra-guatape.jpg");
  });

  it("is empty when the store has nothing to show", async () => {
    await db.prepare("UPDATE products SET visible = 0").run();
    expect(await names()).toEqual([]);
  });
});
