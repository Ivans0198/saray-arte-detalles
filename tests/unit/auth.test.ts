import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashPassword } from "../../app/lib/password.js";
import { findAdminByLogin } from "../../app/lib/auth.server";
import { createTestDb } from "../support/test-db";

const EMAIL = "admin@example.test";
const PASSWORD = "una clave de prueba";

let db: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestDb());
  await db
    .prepare("INSERT INTO admins (email, password_hash) VALUES (?, ?)")
    .bind(EMAIL, await hashPassword(PASSWORD))
    .run();
});
afterEach(() => dispose());

describe("findAdminByLogin", () => {
  it("accepts the right password, ignoring capitals in the email", async () => {
    const admin = await findAdminByLogin(db, "Admin@Example.test ", PASSWORD);
    expect(admin).toEqual({ id: 1, email: EMAIL, sessionVersion: 1 });
  });

  it("rejects a wrong password", async () => {
    expect(await findAdminByLogin(db, EMAIL, "otra clave")).toBeNull();
  });

  it("rejects an email that does not exist", async () => {
    expect(await findAdminByLogin(db, "x@example.test", PASSWORD)).toBeNull();
  });
});

describe("findAdminByLogin with an account that is not active yet", () => {
  it("rejects any password", async () => {
    await db
      .prepare("INSERT INTO admins (email) VALUES ('nueva@example.test')")
      .run();
    expect(await findAdminByLogin(db, "nueva@example.test", "")).toBeNull();
  });
});

describe("hashPassword", () => {
  it("never repeats a hash for the same password", async () => {
    expect(await hashPassword(PASSWORD)).not.toBe(await hashPassword(PASSWORD));
  });
});
