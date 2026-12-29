import { describe, expect, it } from "vitest";
import {
  type ContactInput,
  contactInput,
  formatWhatsapp,
  validateContact,
} from "../../app/lib/contact-rules";

const EMPTY: ContactInput = { whatsapp: "", instagram: "", email: "" };

describe("contact rules", () => {
  it.each([
    ["300 123 4567", "573001234567"],
    ["(300) 123-4567", "573001234567"],
    ["57 300 123 4567", "573001234567"],
    ["+57 300 123 4567", "573001234567"],
    ["+57 604 123 4567", "576041234567"],
    ["+1 (305) 555-0100", "13055550100"],
  ])("reads the WhatsApp %s", (whatsapp, expected) => {
    expect(validateContact({ ...EMPTY, whatsapp })).toEqual({
      ok: true,
      contact: { whatsapp: expected, instagram: null, email: null },
    });
  });

  it.each([
    "300 123",
    "+57 300 123",
    "604 123 4567",
    "305 555 0100 ext 2",
    "+1234567890123456",
    "+0012345678",
    "llámame",
  ])("refuses the WhatsApp %s", (whatsapp) => {
    expect(validateContact({ ...EMPTY, whatsapp })).toEqual({
      ok: false,
      errors: { whatsapp: expect.stringContaining("300 123 4567") },
    });
  });

  it.each([
    "saray.arte_1",
    "@saray.arte_1",
    " https://www.instagram.com/saray.arte_1/ ",
    "instagram.com/saray.arte_1",
    "https://instagram.com/saray.arte_1?igsh=abc",
  ])("reads the Instagram %s", (instagram) => {
    expect(validateContact({ ...EMPTY, instagram })).toEqual({
      ok: true,
      contact: { whatsapp: null, instagram: "saray.arte_1", email: null },
    });
  });

  it.each([
    "saray arte",
    "a".repeat(31),
    "https://example.test/saray",
    "@",
    "https://www.instagram.com/p/C1a2b3/",
    "instagram.com/reel/C1a2b3",
    "https://www.instagram.com/p/",
    "https://www.tiktok.com/@tienda",
    "tiktok.com/@tienda",
  ])("refuses the Instagram %s", (instagram) => {
    expect(validateContact({ ...EMPTY, instagram })).toEqual({
      ok: false,
      errors: { instagram: expect.any(String) },
    });
  });

  it("reads an email without the spaces around it", () => {
    expect(
      validateContact({ ...EMPTY, email: " hola@example.test " }),
    ).toMatchObject({ contact: { email: "hola@example.test" } });
  });

  it.each([
    "hola",
    "hola@example",
    "ho la@example.test",
    "a@example.test,b@example.test",
    "a?cc=b@example.test",
    "a@example.test#x",
    `${"a".repeat(250)}@example.test`,
  ])("refuses the email %s", (email) => {
    expect(validateContact({ ...EMPTY, email })).toEqual({
      ok: false,
      errors: { email: expect.any(String) },
    });
  });

  it("leaves blank fields without a value", () => {
    expect(
      validateContact({ whatsapp: " ", instagram: "", email: "  " }),
    ).toEqual({
      ok: true,
      contact: { whatsapp: null, instagram: null, email: null },
    });
  });

  it("returns one error for each wrong field", () => {
    const result = validateContact({
      whatsapp: "1",
      instagram: "a b",
      email: "x",
    });
    expect(result.ok ? {} : Object.keys(result.errors)).toEqual([
      "whatsapp",
      "instagram",
      "email",
    ]);
  });
});

describe("the contact in the form", () => {
  it("shows each value the way it is written", () => {
    expect(
      contactInput({
        whatsapp: "573001234567",
        instagram: "saray",
        email: "hola@example.test",
      }),
    ).toEqual({
      whatsapp: "+57 300 123 4567",
      instagram: "@saray",
      email: "hola@example.test",
    });
  });

  it("shows a number from another country with its +", () => {
    expect(formatWhatsapp("13055550100")).toBe("+13055550100");
  });

  it("saves the same contact when nothing was changed", () => {
    const contact = {
      whatsapp: "13055550100",
      instagram: "saray",
      email: null,
    };
    expect(validateContact(contactInput(contact))).toEqual({
      ok: true,
      contact,
    });
  });
});
