import { describe, expect, it } from "vitest";
import {
  type MessageInput,
  readMessageInput,
  replyUrl,
  validateMessage,
} from "../../app/lib/message-rules";

const VALID: MessageInput = {
  name: "Ana Ríos",
  reply: "300 123 4567",
  topic: "custom",
  body: "Quiero una taza con un nombre.",
  consent: "1",
};

function errorsOf(fields: Partial<MessageInput>): Record<string, string> {
  const result = validateMessage({ ...VALID, ...fields });
  return result.ok ? {} : result.errors;
}

describe("validateMessage", () => {
  it("returns the message clean, with the phone as WhatsApp needs it", () => {
    expect(
      validateMessage({ ...VALID, name: "  Ana Ríos ", body: " Uno\r\nDos " }),
    ).toEqual({
      ok: true,
      message: {
        name: "Ana Ríos",
        replyKind: "whatsapp",
        replyTo: "573001234567",
        topic: "custom",
        body: "Uno\nDos",
      },
    });
  });

  it("accepts an email to reply to", () => {
    expect(
      validateMessage({ ...VALID, reply: " ana@example.test " }),
    ).toMatchObject({
      message: { replyKind: "email", replyTo: "ana@example.test" },
    });
  });

  it.each(["", "300 123", "ana@", "@ana", "ana@example.test?cc=otra@x.co"])(
    "rejects «%s» to reply to",
    (reply) => {
      expect(Object.keys(errorsOf({ reply }))).toEqual(["reply"]);
    },
  );

  it("names every field that is missing", () => {
    expect(
      Object.keys(
        errorsOf({
          name: " ",
          reply: "",
          topic: "",
          body: "\r\n",
          consent: "",
        }),
      ).sort(),
    ).toEqual(["body", "consent", "name", "reply", "topic"]);
  });

  it("does not accept a topic outside the list", () => {
    expect(errorsOf({ topic: "toString" })).toHaveProperty("topic");
  });

  it.each([
    ["name", 80],
    ["body", 1000],
  ] as const)("limits %s to %i characters", (field, limit) => {
    expect(errorsOf({ [field]: "a".repeat(limit) })).toEqual({});
    expect(errorsOf({ [field]: "a".repeat(limit + 1) })).toHaveProperty(field);
  });

  it("does not accept any value as the authorization", () => {
    expect(errorsOf({ consent: "no" })).toHaveProperty("consent");
  });
});

it("reads a form with fields missing as empty", () => {
  const form = new FormData();
  form.set("name", "Ana");
  expect(readMessageInput(form)).toEqual({
    name: "Ana",
    reply: "",
    topic: "",
    body: "",
    consent: "",
  });
});

describe("replyUrl", () => {
  it("opens a chat that names the person", () => {
    const url = new URL(
      replyUrl({
        name: "Ana & Luz",
        replyKind: "whatsapp",
        replyTo: "573001234567",
      }),
    );
    expect(url.origin + url.pathname).toBe("https://wa.me/573001234567");
    expect(url.searchParams.get("text")).toContain("Hola, Ana & Luz.");
  });

  it("opens an email with its subject", () => {
    expect(
      replyUrl({
        name: "Ana",
        replyKind: "email",
        replyTo: "ana@example.test",
      }),
    ).toBe(
      "mailto:ana@example.test?subject=Tu%20mensaje%20a%20Saray%20Arte%20%26%20Detalles",
    );
  });
});
