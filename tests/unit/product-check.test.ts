import { afterEach, beforeEach, expect, it } from "vitest";
import { checkProduct } from "../../app/lib/product-check.server";
import { EMPTY_PRODUCT_INPUT } from "../../app/lib/product-input";
import { createTestDb } from "../support/test-db";

const PLATE = {
  ...EMPTY_PRODUCT_INPUT,
  name: "Plato",
  place: "Guatapé",
  price: "18.000",
  categoryId: "4",
};

let db: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestDb());
});
afterEach(() => dispose());

it("accepts a product in a category that exists", async () => {
  expect(await checkProduct(db, PLATE)).toMatchObject({
    ok: true,
    values: { categoryId: 4, price: 18000 },
  });
});

it("asks for another category when the chosen one was deleted", async () => {
  await db.prepare("DELETE FROM categories WHERE id = 4").run();
  expect(await checkProduct(db, PLATE)).toEqual({
    ok: false,
    errors: { categoryId: "Elige una categoría." },
  });
});
