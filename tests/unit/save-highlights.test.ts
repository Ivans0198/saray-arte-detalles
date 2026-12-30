import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ProductValues } from "../../app/lib/product-rules";
import {
  createProduct,
  findProductToEdit,
  findTopError,
  updateProduct,
} from "../../app/lib/product-save.server";
import { listAllProducts } from "../../app/lib/products.server";
import { createTestDb } from "../support/test-db";

const PLATE: ProductValues = {
  name: "Plato",
  description: "",
  material: "",
  size: "",
  place: "Guatapé",
  categoryId: 4,
  availability: "in_stock",
  badge: null,
  price: 18000,
  discountPrice: null,
  isWeekly: false,
  isTop: false,
};
const TOP = { ...PLATE, isTop: true };
const WEEKLY = { ...PLATE, isWeekly: true };

let db: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestDb());
});
afterEach(() => dispose());

async function create(name: string, values = PLATE): Promise<number> {
  await createProduct(db, { ...values, name }, name);
  const product = (await listAllProducts(db)).find((one) => one.name === name);
  if (!product) throw new Error(`no se creó ${name}`);
  return product.id;
}

const find = (id: number) => findProductToEdit(db, id);

async function createFourTop(): Promise<number[]> {
  const ids = [];
  for (const name of ["A", "B", "C", "D"]) ids.push(await create(name, TOP));
  return ids;
}

describe("piece of the week", () => {
  it("is only one: marking another replaces it", async () => {
    const first = await create("Primero", WEEKLY);
    const second = await create("Segundo");
    expect(
      await updateProduct(
        db,
        { id: second, version: 1 },
        { ...WEEKLY, name: "Segundo" },
      ),
    ).toBe(true);
    expect(await find(first)).toMatchObject({ isWeekly: false });
    expect(await find(second)).toMatchObject({ isWeekly: true });
  });

  it("bumps the previous one, so an old tab cannot mark it again", async () => {
    const first = await create("Primero", WEEKLY);
    await create("Segundo", WEEKLY);
    expect(
      await updateProduct(
        db,
        { id: first, version: 1 },
        { ...WEEKLY, name: "Primero" },
      ),
    ).toBe(false);
    expect(await find(first)).toMatchObject({ isWeekly: false, version: 2 });
  });

  it("stays when the change that replaced it was not saved", async () => {
    const first = await create("Primero", WEEKLY);
    const second = await create("Segundo");
    await updateProduct(
      db,
      { id: second, version: 9 },
      { ...WEEKLY, name: "Segundo" },
    );
    expect(await find(first)).toMatchObject({ isWeekly: true, version: 1 });
  });

  it("can be created already marked, even when the form arrives twice", async () => {
    const first = await create("Primero", WEEKLY);
    const second = await create("Segundo", WEEKLY);
    await createProduct(db, { ...WEEKLY, name: "Segundo" }, "Segundo");
    expect(await find(first)).toMatchObject({ isWeekly: false });
    expect(await find(second)).toMatchObject({ isWeekly: true });
    expect(await listAllProducts(db)).toHaveLength(2);
  });

  it("can be removed", async () => {
    const id = await create("Primero", WEEKLY);
    await updateProduct(db, { id, version: 1 }, { ...PLATE, name: "Primero" });
    expect(await find(id)).toMatchObject({ isWeekly: false });
  });
});

describe("most ordered", () => {
  it("rejects the fifth and names the four", async () => {
    await createFourTop();
    const id = await create("E");
    const fifth = { ...TOP, name: "E" };
    expect(await updateProduct(db, { id, version: 1 }, fifth)).toBe(false);
    expect(await find(id)).toMatchObject({ isTop: false, version: 1 });
    expect(await findTopError(db, fifth, id)).toBe(
      "Ya hay cuatro: A, B, C y D. Quita uno de esos primero.",
    );
  });

  it("does not create the fifth, nor change the piece of the week", async () => {
    const [first = 0] = await createFourTop();
    await updateProduct(
      db,
      { id: first, version: 1 },
      { ...TOP, isWeekly: true, name: "A" },
    );
    const fifth = { ...TOP, isWeekly: true, name: "E" };
    expect(await createProduct(db, fifth, "E")).toBe(false);
    expect(await listAllProducts(db)).toHaveLength(4);
    expect(await find(first)).toMatchObject({ isWeekly: true });
  });

  it("keeps the piece of the week when changing the fifth is rejected", async () => {
    await createFourTop();
    const weekly = await create("Primero", WEEKLY);
    const id = await create("E");
    const fifth = { ...TOP, isWeekly: true, name: "E" };
    expect(await updateProduct(db, { id, version: 1 }, fifth)).toBe(false);
    expect(await find(weekly)).toMatchObject({ isWeekly: true, version: 1 });
  });

  it("does not turn into the fifth when the form is sent again", async () => {
    const id = await create("E");
    await createFourTop();
    expect(await createProduct(db, { ...TOP, name: "E" }, "E")).toBe(false);
    expect(await find(id)).toMatchObject({ isTop: false });
  });

  it("saves again one of the four", async () => {
    const [first = 0] = await createFourTop();
    const changed = { ...TOP, name: "A", price: 20000 };
    expect(await findTopError(db, changed, first)).toBeNull();
    expect(await updateProduct(db, { id: first, version: 1 }, changed)).toBe(
      true,
    );
    expect(await find(first)).toMatchObject({ isTop: true, price: 20000 });
  });

  it("leaves room when one is removed", async () => {
    const [first = 0] = await createFourTop();
    await updateProduct(db, { id: first, version: 1 }, { ...PLATE, name: "A" });
    expect(await createProduct(db, { ...TOP, name: "E" }, "E")).toBe(true);
  });

  it("lets a product that is not marked be saved with the four taken", async () => {
    await createFourTop();
    expect(await createProduct(db, { ...PLATE, name: "E" }, "E")).toBe(true);
    expect(await findTopError(db, PLATE)).toBeNull();
  });
});
