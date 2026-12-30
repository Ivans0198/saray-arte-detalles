import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createCategory,
  deleteCategory,
  listCategories,
  listCategoriesWithCounts,
  moveCategory,
  renameCategory,
} from "../../app/lib/categories.server";
import { readCategoryName } from "../../app/lib/category-rules";
import type { ProductValues } from "../../app/lib/product-rules";
import { createProduct } from "../../app/lib/product-save.server";
import { listAllProducts } from "../../app/lib/products.server";
import { createTestDb } from "../support/test-db";

const MAGNETS = 1;
const PLATES = 4;
const UNKNOWN = 99;
const PLATE: ProductValues = {
  name: "Plato de prueba",
  description: "",
  material: "",
  size: "",
  place: "Guatapé",
  categoryId: PLATES,
  availability: "in_stock",
  badge: null,
  price: 18000,
  discountPrice: null,
  isWeekly: false,
  isTop: false,
};

describe("readCategoryName", () => {
  it("accepts from 1 to 40 characters, without extra spaces", () => {
    expect(readCategoryName("  Llaveros   de cuero ")).toEqual({
      ok: true,
      name: "Llaveros de cuero",
    });
    expect(readCategoryName("a".repeat(40))).toMatchObject({ ok: true });
  });

  it.each([
    ["an empty name", "   ", "Escribe el nombre."],
    ["a name over 40", "a".repeat(41), "Usa 40 caracteres o menos."],
    ["something that is not text", null, "Escribe el nombre."],
  ])("refuses %s", (_, text, error) => {
    expect(readCategoryName(text)).toEqual({ ok: false, error });
  });
});

describe("categories", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
  });
  afterEach(() => dispose());

  const names = async () => (await listCategories(db)).map(({ name }) => name);

  it("adds one at the end", async () => {
    expect(await createCategory(db, "Llaveros")).toBe("saved");
    expect((await names()).at(-1)).toBe("Llaveros");
  });

  it("refuses a repeated name, whatever its accents and capitals", async () => {
    expect(await createCategory(db, "imanes")).toBe("repeated");
    expect(await createCategory(db, "IMÁNES")).toBe("repeated");
    expect(await names()).toHaveLength(4);
  });

  it("renames one, and its products show the new name", async () => {
    await createProduct(db, PLATE, "envio-1");
    const renamed = { id: PLATES, name: "Platos y bandejas" };
    expect(await renameCategory(db, renamed)).toBe("saved");
    const [product] = await listAllProducts(db);
    expect(product?.category).toBe("Platos y bandejas");
    // El nombre anterior queda libre.
    expect(await createCategory(db, "Platos")).toBe("saved");
  });

  it("lets a name change only its accents or capitals", async () => {
    const renamed = { id: MAGNETS, name: "IMANES" };
    expect(await renameCategory(db, renamed)).toBe("saved");
    expect(await names()).toContain("IMANES");
  });

  it("refuses to rename to the name of another or one that is gone", async () => {
    const taken = { id: MAGNETS, name: "platos" };
    expect(await renameCategory(db, taken)).toBe("repeated");
    const gone = { id: UNKNOWN, name: "Llaveros" };
    expect(await renameCategory(db, gone)).toBe("missing");
  });

  it("moves one to a place", async () => {
    const move = (id: number, place: number) => moveCategory(db, { id, place });
    expect(await move(PLATES, 0)).toBe("saved");
    expect(await names()).toEqual([
      "Platos",
      "Imanes",
      "Imanes de guitarra",
      "Tazas y pocillos",
    ]);
    // Repetir el mismo envío no la mueve otra vez.
    await move(PLATES, 0);
    expect((await names())[0]).toBe("Platos");
    await move(PLATES, 50);
    expect((await names()).at(-1)).toBe("Platos");
    expect(await move(UNKNOWN, 0)).toBe("missing");
  });

  it("counts the products of each one", async () => {
    await createProduct(db, PLATE, "envio-1");
    const counts = (await listCategoriesWithCounts(db)).map(
      ({ productCount }) => productCount,
    );
    expect(counts).toEqual([0, 0, 0, 1]);
  });

  it("deletes one without products, even twice", async () => {
    expect(await deleteCategory(db, PLATES)).toBe(0);
    expect(await names()).not.toContain("Platos");
    expect(await deleteCategory(db, PLATES)).toBe(0);
  });

  it("does not delete one with products and says how many it has", async () => {
    await createProduct(db, PLATE, "envio-1");
    await createProduct(db, PLATE, "envio-2");
    expect(await deleteCategory(db, PLATES)).toBe(2);
    expect(await names()).toContain("Platos");
  });
});
