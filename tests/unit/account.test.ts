import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  activateAccount,
  changePassword,
  findActivation,
  newPasswordErrors,
} from "../../app/lib/account.server";
import {
  adminLinkStatements,
  hashLinkToken,
  newLinkToken,
} from "../../app/lib/admin-link.js";
import {
  findAdminByLogin,
  findSessionAdmin,
  safeReturnPath,
} from "../../app/lib/auth.server";
import { createTestDb } from "../support/test-db";

const EMAIL = "saray@example.test";
const PASSWORD = "una clave de prueba";
const NEW_PASSWORD = "otra clave de prueba";
const NOW = new Date("2027-01-10T12:00:00.000Z");
const ALMOST_A_DAY_LATER = new Date("2027-01-11T11:59:59.000Z");
const A_DAY_LATER = new Date("2027-01-11T12:00:00.000Z");

let db: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestDb());
});
afterEach(() => dispose());

async function createLink(email = EMAIL): Promise<string> {
  const token = newLinkToken();
  const statements = await adminLinkStatements(email, token, NOW);
  await db.batch(statements.map((sql) => db.prepare(sql)));
  return token;
}

describe("activation link", () => {
  it("lets the admin choose a password and sign in with it", async () => {
    const token = await createLink("Saray@Example.test ");
    const admin = await activateAccount(db, {
      token,
      password: PASSWORD,
      now: NOW,
    });
    expect(admin).toMatchObject({ email: EMAIL });
    expect(await findAdminByLogin(db, EMAIL, PASSWORD)).toEqual(admin);
  });

  it("works only once", async () => {
    const token = await createLink();
    await activateAccount(db, { token, password: PASSWORD, now: NOW });
    const again = await activateAccount(db, {
      token,
      password: NEW_PASSWORD,
      now: NOW,
    });
    expect(again).toBeNull();
    expect(await findAdminByLogin(db, EMAIL, PASSWORD)).not.toBeNull();
    expect(await findAdminByLogin(db, EMAIL, NEW_PASSWORD)).toBeNull();
  });

  it("works once even when it is sent twice at the same time", async () => {
    const token = await createLink();
    const results = await Promise.all([
      activateAccount(db, { token, password: PASSWORD, now: NOW }),
      activateAccount(db, { token, password: NEW_PASSWORD, now: NOW }),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("expires after 24 hours", async () => {
    const token = await createLink();
    expect(await findActivation(db, token, ALMOST_A_DAY_LATER)).toEqual({
      email: EMAIL,
    });
    expect(await findActivation(db, token, A_DAY_LATER)).toBeNull();
    expect(
      await activateAccount(db, {
        token,
        password: PASSWORD,
        now: A_DAY_LATER,
      }),
    ).toBeNull();
  });

  it("stops working when a newer one is created", async () => {
    const first = await createLink();
    const second = await createLink();
    expect(await findActivation(db, first, NOW)).toBeNull();
    expect(await findActivation(db, second, NOW)).not.toBeNull();
  });

  it("does not cancel the link of another account", async () => {
    const other = await createLink("otra@example.test");
    await createLink();
    expect(await findActivation(db, other, NOW)).not.toBeNull();
  });

  it("is never stored, only its hash", async () => {
    const token = await createLink();
    const { results } = await db.prepare("SELECT * FROM admin_links").all();
    expect(JSON.stringify(results)).not.toContain(token);
    expect(results).toMatchObject([{ token_hash: await hashLinkToken(token) }]);
  });

  it("recovers an account: the old password and its sessions stop working", async () => {
    const before = await activateAccount(db, {
      token: await createLink(),
      password: PASSWORD,
      now: NOW,
    });
    await activateAccount(db, {
      token: await createLink(),
      password: NEW_PASSWORD,
      now: NOW,
    });
    expect(await findAdminByLogin(db, EMAIL, PASSWORD)).toBeNull();
    expect(await findAdminByLogin(db, EMAIL, NEW_PASSWORD)).not.toBeNull();
    expect(before && (await findSessionAdmin(db, before))).toBeNull();
  });

  it.each(["sin-arroba", "a'b@example.test", ""])(
    "refuses the email %j",
    async (email) => {
      await expect(
        adminLinkStatements(email, newLinkToken(), NOW),
      ).rejects.toThrow("correo");
    },
  );
});

describe("newPasswordErrors", () => {
  it("accepts 12 characters and refuses 11", () => {
    const enough = "a".repeat(12);
    const short = "a".repeat(11);
    expect(newPasswordErrors(enough, enough)).toEqual({});
    expect(newPasswordErrors(short, short)).toEqual({
      password: "Usa 12 caracteres o más.",
    });
  });

  it("asks to repeat the same password", () => {
    expect(newPasswordErrors(PASSWORD, NEW_PASSWORD)).toEqual({
      repeated: "Las dos contraseñas no coinciden.",
    });
  });

  it("reports both problems at once", () => {
    expect(Object.keys(newPasswordErrors("corta", "otra"))).toEqual([
      "password",
      "repeated",
    ]);
  });
});

describe("changePassword", () => {
  async function activeAdmin() {
    const admin = await activateAccount(db, {
      token: await createLink(),
      password: PASSWORD,
      now: NOW,
    });
    if (!admin) throw new Error("La cuenta de prueba no se activó");
    return admin;
  }

  it("replaces the password and closes the sessions that were open", async () => {
    const before = await activeAdmin();
    const after = await changePassword(db, before, {
      current: PASSWORD,
      next: NEW_PASSWORD,
    });
    expect(await findAdminByLogin(db, EMAIL, NEW_PASSWORD)).toEqual(after);
    expect(await findAdminByLogin(db, EMAIL, PASSWORD)).toBeNull();
    expect(await findSessionAdmin(db, before)).toBeNull();
    expect(after && (await findSessionAdmin(db, after))).toEqual(after);
  });

  it("cancels a link that was still waiting to be used", async () => {
    const admin = await activeAdmin();
    const token = await createLink();
    await changePassword(db, admin, { current: PASSWORD, next: NEW_PASSWORD });
    expect(await findActivation(db, token, NOW)).toBeNull();
  });

  it("changes nothing when the current password is wrong", async () => {
    const admin = await activeAdmin();
    const result = await changePassword(db, admin, {
      current: "no es la actual",
      next: NEW_PASSWORD,
    });
    expect(result).toBeNull();
    expect(await findAdminByLogin(db, EMAIL, PASSWORD)).toEqual(admin);
  });
});

describe("safeReturnPath", () => {
  it.each([
    ["/admin", "/admin"],
    ["/admin/productos/3", "/admin/productos/3"],
    ["/admin?q=iman", "/admin?q=iman"],
  ])("keeps %j", (path, expected) => {
    expect(safeReturnPath(path)).toBe(expected);
  });

  it.each([
    null,
    "",
    "/tienda",
    "/administrar",
    "https://example.test/admin",
    "//example.test/admin",
    "/\\example.test/admin",
    "/admin/../tienda",
    "/admin/salir",
    "/admin/ingresar?volver=/admin",
  ])("sends %j to the product list", (path) => {
    expect(safeReturnPath(path)).toBe("/admin");
  });
});
