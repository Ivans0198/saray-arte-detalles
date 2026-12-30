import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ProductValues } from "../../app/lib/product-rules";
import {
  createProduct,
  findProductToEdit,
  updateProduct,
} from "../../app/lib/product-save.server";
import { listAllProducts } from "../../app/lib/products.server";
import { createTestDb } from "../support/test-db";

const MUG: ProductValues = {
  name: "Pocillo de prueba",
  description: "Hecho a mano",
  material: "Cerámica",
  size: "9 cm",
  place: "Guatapé",
  categoryId: 3,
  availability: "made_to_order",
  badge: "Nuevo",
  price: 18000,
  discountPrice: 15000,
  isWeekly: false,
  isTop: false,
};

let db: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestDb());
});
afterEach(() => dispose());

async function createMug(): Promise<number> {
  await createProduct(db, MUG, "envio-1");
  const [product] = await listAllProducts(db);
  if (!product) throw new Error("no se creó el producto");
  return product.id;
}

describe("createProduct", () => {
  it("saves every field, hidden and with version 1", async () => {
    const id = await createMug();
    expect(await findProductToEdit(db, id)).toEqual({
      ...MUG,
      id,
      version: 1,
      isVisible: false,
    });
    expect(await listAllProducts(db)).toMatchObject([
      { slug: "pocillo-de-prueba", visible: false },
    ]);
  });

  it("gives its own address to each product with the same name", async () => {
    await createProduct(db, MUG, "envio-1");
    await createProduct(db, MUG, "envio-2");
    const slugs = (await listAllProducts(db)).map(({ slug }) => slug);
    expect(slugs).toEqual(["pocillo-de-prueba", "pocillo-de-prueba-2"]);
  });

  it("creates one product when the same form arrives twice", async () => {
    await createProduct(db, MUG, "envio-1");
    await createProduct(db, MUG, "envio-1");
    expect(await listAllProducts(db)).toHaveLength(1);
  });

  it("saves the last values when the same form is sent again with changes", async () => {
    await createProduct(db, MUG, "envio-1");
    await createProduct(db, { ...MUG, price: 20000 }, "envio-1");
    expect(await listAllProducts(db)).toMatchObject([{ price: 20000 }]);
  });

  it("creates one product when both copies arrive at the same time", async () => {
    await Promise.all([
      createProduct(db, MUG, "envio-1"),
      createProduct(db, MUG, "envio-1"),
    ]);
    expect(await listAllProducts(db)).toHaveLength(1);
  });

  it("keeps two products with the same name that arrive at the same time", async () => {
    await Promise.all([
      createProduct(db, MUG, "envio-1"),
      createProduct(db, MUG, "envio-2"),
    ]);
    expect(await listAllProducts(db)).toHaveLength(2);
  });
});

describe("updateProduct", () => {
  it("saves the changes, raises the version and keeps the address", async () => {
    const id = await createMug();
    const changes = { ...MUG, name: "Otro nombre", price: 20000 };
    expect(await updateProduct(db, { id, version: 1 }, changes)).toBe(true);
    expect(await findProductToEdit(db, id)).toMatchObject({
      name: "Otro nombre",
      price: 20000,
      version: 2,
    });
    expect(await listAllProducts(db)).toMatchObject([
      { slug: "pocillo-de-prueba" },
    ]);
  });

  it("removes the discount", async () => {
    const id = await createMug();
    await updateProduct(
      db,
      { id, version: 1 },
      { ...MUG, discountPrice: null },
    );
    expect(await findProductToEdit(db, id)).toMatchObject({
      price: 18000,
      discountPrice: null,
    });
  });

  it("accepts again the same changes, already saved", async () => {
    const id = await createMug();
    const changes = { ...MUG, name: "Otro nombre", badge: null };
    await updateProduct(db, { id, version: 1 }, changes);
    expect(await updateProduct(db, { id, version: 1 }, changes)).toBe(true);
    expect(await findProductToEdit(db, id)).toMatchObject({ version: 2 });
  });

  it("rejects an old version and changes nothing", async () => {
    const id = await createMug();
    await updateProduct(db, { id, version: 1 }, { ...MUG, name: "Primero" });
    const isSaved = await updateProduct(
      db,
      { id, version: 1 },
      { ...MUG, name: "Segundo" },
    );
    expect(isSaved).toBe(false);
    expect(await findProductToEdit(db, id)).toMatchObject({
      name: "Primero",
      version: 2,
    });
  });
});

describe("findProductToEdit", () => {
  it("returns null when the product does not exist", async () => {
    expect(await findProductToEdit(db, 999)).toBeNull();
  });
});
