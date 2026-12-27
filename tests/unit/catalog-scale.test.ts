import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sessionCookie } from "../../app/lib/auth.server";
import { loader } from "../../app/routes/admin-products";
import { createTestDb } from "../support/test-db";

const PRODUCTS = 300;
const PHOTOS_EACH = 8;
const LIMIT_MS = 1000;
const SERIES = "WITH RECURSIVE n(i) AS (SELECT 0 UNION ALL SELECT i + 1 FROM n";

describe("the panel list with a full catalogue", () => {
  let env: Env;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    const storage = await createTestDb();
    dispose = storage.dispose;
    env = {
      DB: storage.db,
      FOTOS: storage.photos,
      SESSION_SECRET: "secreto-solo-de-pruebas",
    } as Env;
    await storage.db.batch([
      storage.db
        .prepare(
          `${SERIES} WHERE i < ?)
           INSERT INTO products (slug, name, place, category_id, price, visible)
           SELECT 'producto-' || i, 'Producto ' || i, 'Medellín', 1 + i % 4,
                  10000 + i, 1 FROM n`,
        )
        .bind(PRODUCTS - 1),
      storage.db
        .prepare(
          `${SERIES} WHERE i < ?)
           INSERT INTO product_photos (product_id, path, position)
           SELECT p.id, '/media/' || p.id || '-' || i || '.jpg', i
           FROM products p JOIN n`,
        )
        .bind(PHOTOS_EACH - 1),
      storage.db.prepare(
        "INSERT INTO admins (id, email, password_hash) VALUES (1, 'a@example.test', 'x')",
      ),
    ]);
  });
  afterEach(() => dispose());

  it("answers 300 products in less than a second", async () => {
    const admin = { id: 1, email: "a@example.test", sessionVersion: 1 };
    const request = new Request("http://localhost/admin", {
      headers: { Cookie: await sessionCookie(env, admin) },
    });
    const start = performance.now();
    const list = await loader({
      request,
      params: {},
      context: { env },
    } as unknown as Parameters<typeof loader>[0]);
    const elapsed = performance.now() - start;

    expect(list.products).toHaveLength(PRODUCTS);
    expect(list.products[0]?.photo).toBe("/media/1-0.jpg");
    expect(elapsed).toBeLessThan(LIMIT_MS);
  });
});
