import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  listOrderProducts,
  parseProductIds,
} from "../../app/lib/order-products.server";
import { loader } from "../../app/routes/order-products";
import { createTestDb } from "../support/test-db";

describe("the ids of an order", () => {
  it("are read in order", () => {
    expect(parseProductIds("3,12")).toEqual([3, 12]);
  });

  it.each([null, "", "a", "1,", "1,,2", "-1", "1.5", "1 OR 1", "9".repeat(20)])(
    "are refused when they are %s",
    (text) => {
      expect(parseProductIds(text)).toBeNull();
    },
  );

  it("are at most the size of the catalogue", () => {
    const ids = (count: number) => Array(count).fill(1).join(",");
    expect(parseProductIds(ids(300))).toHaveLength(300);
    expect(parseProductIds(ids(301))).toBeNull();
  });
});

describe("the products of an order", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;
  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
  });
  afterEach(() => dispose());

  async function insert(id: number, visible = 1, hasPhoto = true) {
    await db
      .prepare(
        `INSERT INTO products (id, slug, name, place, category_id, price, discount_price, visible)
         VALUES (?, ?, 'Imán', 'Guatapé', 1, 18000, 15000, ?)`,
      )
      .bind(id, `p${id}`, visible)
      .run();
    if (!hasPhoto) return;
    await db
      .prepare(
        "INSERT INTO product_photos (product_id, path, position) VALUES (?, '/a.jpg', 0)",
      )
      .bind(id)
      .run();
  }

  it("are only the asked ones that the store shows", async () => {
    await insert(1);
    await insert(2, 0);
    await insert(3, 1, false);
    await insert(4);
    expect(await listOrderProducts(db, [1, 2, 3, 99])).toEqual([
      {
        id: 1,
        slug: "p1",
        name: "Imán",
        place: "Guatapé",
        photo: "/a.jpg",
        price: 18000,
        discountPrice: 15000,
        availability: "in_stock",
      },
    ]);
  });

  it("can be as many as the catalogue", async () => {
    await insert(300);
    const ids = Array.from({ length: 300 }, (_, index) => index + 1);
    expect(await listOrderProducts(db, ids)).toHaveLength(1);
  });

  it("come with no number while the store has no WhatsApp", async () => {
    await insert(1);
    const request = new Request("https://tienda.test/pedido/productos?ids=1");
    const response = await loader({
      request,
      context: { env: { DB: db } },
    } as unknown as Parameters<typeof loader>[0]);
    expect(await response.json()).toMatchObject({
      whatsapp: null,
      products: [{ id: 1 }],
    });
  });
});
