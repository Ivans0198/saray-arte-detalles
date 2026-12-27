import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { servePhoto } from "../../app/lib/media.server";
import { createTestDb } from "../support/test-db";

let photos: R2Bucket;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ photos, dispose } = await createTestDb());
});
afterEach(() => dispose());

describe("servePhoto", () => {
  it("sends the photo with its type and a permanent cache", async () => {
    await photos.put("foto.webp", "contenido", {
      httpMetadata: { contentType: "image/webp" },
    });

    const response = await servePhoto(photos, "foto.webp");

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("contenido");
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=31536000, immutable",
    );
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("answers 404, without cache, when the photo does not exist", async () => {
    const response = await servePhoto(photos, "no-existe.jpg");
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
