import type { ContactMessage } from "./message-rules";

const PAGE_SIZE = 20;
const SNIPPET_LENGTH = 240;

export interface MessageSummary extends Pick<ContactMessage, "name" | "topic"> {
  id: number;
  snippet: string;
  /** Cuándo llegó, en hora de Colombia. */
  received: string;
  isRead: boolean;
}

export interface MessagePage {
  messages: MessageSummary[];
  total: number;
  page: number;
  pageCount: number;
}

export interface ReceivedMessage extends ContactMessage {
  id: number;
  received: string;
  isRead: boolean;
}

interface Stamps {
  createdAt: string;
  readAt: string | null;
}

const COLOMBIA_TIME = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

/** La base guarda la hora UTC, sin decirlo: 2026-12-30 15:04:05. */
function withDates<T extends Stamps>({ createdAt, readAt, ...message }: T) {
  return {
    ...message,
    received: COLOMBIA_TIME.format(new Date(`${createdAt.replace(" ", "T")}Z`)),
    isRead: readAt !== null,
  };
}

/**
 * Guarda un mensaje. El mismo formulario, repetido, queda una sola vez con lo
 * último que se escribió: la primera respuesta pudo perderse.
 */
export async function saveMessage(
  db: D1Database,
  { name, replyKind, replyTo, topic, body }: ContactMessage,
  submissionId: string,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO contact_messages
         (submission_id, name, reply_kind, reply_to, topic, body)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (submission_id) DO UPDATE SET
         name = excluded.name, reply_kind = excluded.reply_kind,
         reply_to = excluded.reply_to, topic = excluded.topic,
         body = excluded.body, read_at = NULL
       WHERE (name, reply_to, topic, body) IS NOT
         (excluded.name, excluded.reply_to, excluded.topic, excluded.body)`,
    )
    .bind(submissionId, name, replyKind, replyTo, topic, body)
    .run();
}

export async function countUnread(db: D1Database): Promise<number> {
  const count = await db
    .prepare("SELECT count(*) FROM contact_messages WHERE read_at IS NULL")
    .first<number>("count(*)");
  return count ?? 0;
}

/** Una página, del más nuevo al más viejo. Una que no existe da la más cercana. */
export async function listMessages(
  db: D1Database,
  wanted: number,
): Promise<MessagePage> {
  const total =
    (await db
      .prepare("SELECT count(*) FROM contact_messages")
      .first<number>("count(*)")) ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, wanted), pageCount);
  const { results } = await db
    .prepare(
      `SELECT id, name, topic, substr(body, 1, ${SNIPPET_LENGTH}) AS snippet,
              created_at AS createdAt, read_at AS readAt
       FROM contact_messages ORDER BY id DESC LIMIT ? OFFSET ?`,
    )
    .bind(PAGE_SIZE, (page - 1) * PAGE_SIZE)
    .all<Omit<MessageSummary, "received" | "isRead"> & Stamps>();
  return { messages: results.map(withDates), total, page, pageCount };
}

export async function findMessage(
  db: D1Database,
  id: number,
): Promise<ReceivedMessage | null> {
  const message = await db
    .prepare(
      `SELECT id, name, reply_kind AS replyKind, reply_to AS replyTo, topic,
              body, created_at AS createdAt, read_at AS readAt
       FROM contact_messages WHERE id = ?`,
    )
    .bind(id)
    .first<ContactMessage & { id: number } & Stamps>();
  return message && withDates(message);
}

export async function markRead(db: D1Database, id: number): Promise<void> {
  await db
    .prepare(
      `UPDATE contact_messages SET read_at = CURRENT_TIMESTAMP
       WHERE id = ? AND read_at IS NULL`,
    )
    .bind(id)
    .run();
}

/** Borra el mensaje con todos sus datos. */
export async function deleteMessage(db: D1Database, id: number): Promise<void> {
  await db.prepare("DELETE FROM contact_messages WHERE id = ?").bind(id).run();
}
