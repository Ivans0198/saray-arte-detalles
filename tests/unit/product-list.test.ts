import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  filterProducts,
  readProductFilter,
} from "../../app/lib/product-filter";
import {
  countProducts,
  setVisibility,
} from "../../app/lib/product-list.server";
import {
  type Product,
  listAllProducts,
  listStoreProducts,
} from "../../app/lib/products.server";
import { createTestDb } from "../support/test-db";

const MAGNETS = 1;
const PLATES = 4;

function product(changes: Partial<Product>): Product {
  return {
    id: 1,
    slug: "x",
    name: "Imán",
    category: "Imanes",
    categoryId: MAGNETS,
    place: "Medellín",
    availability: "in_stock",
    badge: null,
    price: 1000,
    discountPrice: null,
    photo: "/fotos/x.jpg",
    visible: true,
    ...changes,
  };
}

describe("readProductFilter", () => {
  const read = (query: string) => readProductFilter(new URLSearchParams(query));

  it("reads the search and the category", () => {
    expect(read("q=chiva&categoria=4")).toEqual({
      search: "chiva",
      categoryId: 4,
    });
  });

  it("takes anything strange as no filter", () => {
    const everything = { search: "", categoryId: null };
    expect(read("")).toEqual(everything);
    expect(read("categoria=")).toEqual(everything);
    expect(read("categoria=x")).toEqual(everything);
    expect(read("categoria=-1")).toEqual(everything);
  });
});

describe("filterProducts", () => {
  const products = [
    product({ id: 1, name: "Imán guacamaya" }),
    product({ id: 2, name: "Plato GUACAMAYA", categoryId: PLATES }),
    product({ id: 3, name: "Imán chiva" }),
  ];
  const ids = (search: string, categoryId: number | null) =>
    filterProducts(products, { search, categoryId }).map(({ id }) => id);

  it("returns everything without filters", () => {
    expect(ids("", null)).toEqual([1, 2, 3]);
    expect(ids("   ", null)).toEqual([1, 2, 3]);
  });

  it("finds part of a name ignoring accents, capitals and extra spaces", () => {
    expect(ids("GUACAMÁYA", null)).toEqual([1, 2]);
    expect(ids("  iman   chi ", null)).toEqual([3]);
  });

  it("filters by category, alone and with a search", () => {
    expect(ids("", PLATES)).toEqual([2]);
    expect(ids("chiva", PLATES)).toEqual([]);
  });
});

describe("countProducts", () => {
  it("counts published, sold out and hidden, a product in more than one", () => {
    expect(
      countProducts([
        product({}),
        product({ availability: "sold_out" }),
        product({ availability: "sold_out", visible: false }),
        product({ photo: null }),
      ]),
    ).toEqual({ published: 2, soldOut: 2, hidden: 1 });
  });
});

describe("setVisibility", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
    await db.batch([
      db.prepare(
        `INSERT INTO products (id, slug, name, place, category_id, price)
         VALUES (1, 'con-foto', 'Con foto', 'Medellín', 1, 1000),
                (2, 'sin-foto', 'Sin foto', 'Medellín', 1, 1000)`,
      ),
      db.prepare(
        "INSERT INTO product_photos (product_id, path, position) VALUES (1, '/fotos/x.jpg', 0)",
      ),
    ]);
  });
  afterEach(() => dispose());

  it("shows and hides a product in the store", async () => {
    expect(await setVisibility(db, 1, true)).toBe("saved");
    expect(await listStoreProducts(db)).toHaveLength(1);
    expect(await setVisibility(db, 1, false)).toBe("saved");
    expect(await listStoreProducts(db)).toHaveLength(0);
    expect(await listAllProducts(db)).toHaveLength(2);
  });

  it("does not show a product without photos", async () => {
    expect(await setVisibility(db, 2, true)).toBe("without-photo");
    expect(await listAllProducts(db)).toMatchObject([
      { visible: false },
      { visible: false },
    ]);
  });

  it("hides a product without photos", async () => {
    await db.prepare("UPDATE products SET visible = 1 WHERE id = 2").run();
    expect(await setVisibility(db, 2, false)).toBe("saved");
  });

  it("says when the product does not exist", async () => {
    expect(await setVisibility(db, 99, true)).toBe("missing");
    expect(await setVisibility(db, 99, false)).toBe("missing");
  });

  it("does not make an open form look outdated", async () => {
    await setVisibility(db, 1, true);
    const row = await db
      .prepare("SELECT version FROM products WHERE id = 1")
      .first();
    expect(row).toEqual({ version: 1 });
  });
});
