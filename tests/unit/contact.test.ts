import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getContact, saveContact } from "../../app/lib/contact.server";
import { createTestDb } from "../support/test-db";

const CONTACT = {
  whatsapp: "573001234567",
  instagram: "tienda.prueba",
  email: "tienda@example.test",
};

describe("store contact", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;
  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
  });
  afterEach(() => dispose());

  it("starts empty", async () => {
    expect(await getContact(db)).toEqual({
      whatsapp: null,
      instagram: null,
      email: null,
    });
  });

  it("returns what was saved", async () => {
    await saveContact(db, CONTACT);
    expect(await getContact(db)).toEqual(CONTACT);
  });

  it("clears one value and keeps the others", async () => {
    await saveContact(db, CONTACT);
    await saveContact(db, { ...CONTACT, instagram: null });
    expect(await getContact(db)).toEqual({ ...CONTACT, instagram: null });
  });

  it.each([1, 2])("refuses another contact with id %i", async (id) => {
    await expect(
      db.prepare("INSERT INTO store_contact (id) VALUES (?)").bind(id).run(),
    ).rejects.toThrow(/UNIQUE|CHECK/);
  });

  it.each([
    ["whatsapp", "+57 300"],
    ["whatsapp", "1234567"],
    ["instagram", ""],
    ["email", ""],
  ])("refuses the %s «%s» in the database", async (column, value) => {
    await expect(
      db.prepare(`UPDATE store_contact SET ${column} = ?`).bind(value).run(),
    ).rejects.toThrow(/CHECK/);
  });
});
