import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  type StoreTexts,
  readStoreTexts,
  validateStoreTexts,
} from "../../app/lib/store-text-rules";
import {
  getStoreTexts,
  saveStoreTexts,
} from "../../app/lib/store-texts.server";
import { createTestDb } from "../support/test-db";

const TEXTS: StoreTexts = {
  welcomeTitle: "Recuerdos de Antioquia",
  welcomeTagline: "Hechos con amor.",
  welcomeBody: "Primer párrafo.\n\nSegundo párrafo.",
  aboutTitle: "Nuestra historia",
  aboutBody: "Uno.\n\nDos.",
  aboutClosing: "Gracias por venir.",
  shippingBody: "Enviamos a todo el país.",
};
const LIMITS: [keyof StoreTexts, number][] = [
  ["welcomeTitle", 80],
  ["welcomeTagline", 80],
  ["welcomeBody", 600],
  ["aboutTitle", 120],
  ["aboutBody", 2000],
  ["aboutClosing", 200],
  ["shippingBody", 3000],
];
const REQUIRED = LIMITS.map(([name]) => name).filter(
  (name) => name !== "shippingBody",
);

describe("store text rules", () => {
  it("accepts complete texts", () => {
    expect(validateStoreTexts(TEXTS)).toEqual({ ok: true, texts: TEXTS });
  });

  it.each(REQUIRED)("requires %s", (name) => {
    expect(validateStoreTexts({ ...TEXTS, [name]: "  \r\n " })).toEqual({
      ok: false,
      errors: { [name]: "Escribe este texto." },
    });
  });

  it("lets the shipping text be empty", () => {
    expect(validateStoreTexts({ ...TEXTS, shippingBody: " " })).toEqual({
      ok: true,
      texts: { ...TEXTS, shippingBody: "" },
    });
  });

  it.each(LIMITS)("accepts %s with %i characters", (name, limit) => {
    const texts = { ...TEXTS, [name]: "a".repeat(limit) };
    expect(validateStoreTexts(texts)).toEqual({ ok: true, texts });
  });

  it.each(LIMITS)("refuses %s above %i characters", (name, limit) => {
    expect(
      validateStoreTexts({ ...TEXTS, [name]: "a".repeat(limit + 1) }),
    ).toEqual({
      ok: false,
      errors: { [name]: `Usa ${limit} caracteres o menos.` },
    });
  });

  it("reports every wrong field at once", () => {
    const result = validateStoreTexts({
      ...TEXTS,
      welcomeTitle: "",
      aboutTitle: "",
    });
    expect(result).toMatchObject({
      errors: {
        welcomeTitle: expect.any(String),
        aboutTitle: expect.any(String),
      },
    });
  });

  it("counts a line break of the form as one character", () => {
    const body = `${"a".repeat(299)}\r\n${"b".repeat(300)}`;
    expect(validateStoreTexts({ ...TEXTS, welcomeBody: body })).toMatchObject({
      ok: true,
      texts: { welcomeBody: `${"a".repeat(299)}\n${"b".repeat(300)}` },
    });
  });

  it("reads the form, with a missing field as empty", () => {
    const form = new FormData();
    form.set("welcomeTitle", "Hola");
    expect(readStoreTexts(form)).toEqual({
      welcomeTitle: "Hola",
      welcomeTagline: "",
      welcomeBody: "",
      aboutTitle: "",
      aboutBody: "",
      aboutClosing: "",
      shippingBody: "",
    });
  });
});

describe("saved store texts", () => {
  let db: D1Database;
  let dispose: () => Promise<void>;
  beforeEach(async () => {
    ({ db, dispose } = await createTestDb());
  });
  afterEach(() => dispose());

  it("start with the texts of the design, all valid", async () => {
    const texts = await getStoreTexts(db);
    expect(texts.welcomeTitle).toBe(
      "Artesanías colombianas y recuerdos bonitos",
    );
    expect(validateStoreTexts(texts)).toEqual({ ok: true, texts });
  });

  it("start without a shipping text", async () => {
    expect((await getStoreTexts(db)).shippingBody).toBe("");
  });

  it("return what was saved, line breaks included", async () => {
    await saveStoreTexts(db, TEXTS);
    expect(await getStoreTexts(db)).toEqual(TEXTS);
  });

  it("refuse an empty title in the database", async () => {
    await expect(
      db.prepare("UPDATE store_texts SET welcome_title = ''").run(),
    ).rejects.toThrow(/CHECK/);
  });
});
