import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ContactMessage } from "../../app/lib/message-rules";
import {
  countUnread,
  deleteMessage,
  findMessage,
  listMessages,
  markRead,
  saveMessage,
} from "../../app/lib/messages.server";
import { createTestDb } from "../support/test-db";

const MESSAGE: ContactMessage = {
  name: "Ana",
  replyKind: "email",
  replyTo: "ana@example.test",
  topic: "order",
  body: "Uno\nDos",
};

let db: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestDb());
});
afterEach(() => dispose());

async function save(submissionId: string, changes = {}): Promise<number> {
  await saveMessage(db, { ...MESSAGE, ...changes }, submissionId);
  const [newest] = (await listMessages(db, 1)).messages;
  if (!newest) throw new Error("no se guardó el mensaje");
  return newest.id;
}

describe("saveMessage", () => {
  it("keeps what was written, unread", async () => {
    const id = await save("envio-1");
    expect(await findMessage(db, id)).toMatchObject({
      ...MESSAGE,
      isRead: false,
    });
  });

  it("saves once the same form", async () => {
    await save("envio-1");
    await save("envio-1");
    expect(await listMessages(db, 1)).toMatchObject({ total: 1 });
  });

  it("keeps the last version of a form that was corrected, unread again", async () => {
    const id = await save("envio-1");
    await markRead(db, id);
    await save("envio-1", { body: "Corregido" });
    expect(await findMessage(db, id)).toMatchObject({
      body: "Corregido",
      isRead: false,
    });
  });

  it("does not turn a read message into unread when it arrives again", async () => {
    const id = await save("envio-1");
    await markRead(db, id);
    await save("envio-1");
    expect(await countUnread(db)).toBe(0);
  });
});

it("counts only the unread ones", async () => {
  const first = await save("envio-1");
  await save("envio-2");
  expect(await countUnread(db)).toBe(2);
  await markRead(db, first);
  expect(await countUnread(db)).toBe(1);
  expect(await findMessage(db, first)).toMatchObject({ isRead: true });
});

it("shows the date in Colombia time", async () => {
  const id = await save("envio-1");
  await db
    .prepare("UPDATE contact_messages SET created_at = '2026-12-31 02:30:00'")
    .run();
  const message = await findMessage(db, id);
  expect(message?.received).toContain("30 de diciembre de 2026");
  expect(message?.received).toContain("9:30");
});

it("deletes every trace of a message, and only that one", async () => {
  const id = await save("envio-1");
  await save("envio-2");
  await deleteMessage(db, id);
  expect(await findMessage(db, id)).toBeNull();
  expect(await listMessages(db, 1)).toMatchObject({ total: 1 });
});

describe("listMessages", () => {
  it("is empty without messages", async () => {
    expect(await listMessages(db, 1)).toEqual({
      messages: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it("goes from the newest to the oldest, twenty per page", async () => {
    for (let number = 1; number <= 21; number += 1) {
      await saveMessage(
        db,
        { ...MESSAGE, name: `Persona ${number}` },
        `envio-${number}`,
      );
    }
    const first = await listMessages(db, 1);
    expect(first).toMatchObject({ total: 21, page: 1, pageCount: 2 });
    expect(first.messages).toHaveLength(20);
    expect(first.messages[0]?.name).toBe("Persona 21");
    const last = await listMessages(db, 9);
    expect(last.page).toBe(2);
    expect(last.messages.map(({ name }) => name)).toEqual(["Persona 1"]);
  });
});
