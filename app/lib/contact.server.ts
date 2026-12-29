import type { Contact } from "./contact-rules";

export async function getContact(db: D1Database): Promise<Contact> {
  const contact = await db
    .prepare("SELECT whatsapp, instagram, email FROM store_contact")
    .first<Contact>();
  if (contact === null) {
    throw new Error("Falta la fila de store_contact que crea la migración");
  }
  return contact;
}

/** Guarda los tres datos a la vez: un nulo borra el que había. */
export async function saveContact(
  db: D1Database,
  { whatsapp, instagram, email }: Contact,
): Promise<void> {
  await db
    .prepare("UPDATE store_contact SET whatsapp = ?, instagram = ?, email = ?")
    .bind(whatsapp, instagram, email)
    .run();
}
