import type { StoreTexts } from "./store-text-rules";

export async function getStoreTexts(db: D1Database): Promise<StoreTexts> {
  const texts = await db
    .prepare(
      `SELECT welcome_title AS welcomeTitle, welcome_tagline AS welcomeTagline,
              welcome_body AS welcomeBody, about_title AS aboutTitle,
              about_body AS aboutBody, about_closing AS aboutClosing,
              shipping_body AS shippingBody
       FROM store_texts`,
    )
    .first<StoreTexts>();
  if (texts === null) {
    throw new Error("Falta la fila de store_texts que crea la migración");
  }
  return texts;
}

/** Guarda los siete textos a la vez. */
export async function saveStoreTexts(
  db: D1Database,
  texts: StoreTexts,
): Promise<void> {
  await db
    .prepare(
      `UPDATE store_texts
       SET welcome_title = ?, welcome_tagline = ?, welcome_body = ?,
           about_title = ?, about_body = ?, about_closing = ?,
           shipping_body = ?`,
    )
    .bind(
      texts.welcomeTitle,
      texts.welcomeTagline,
      texts.welcomeBody,
      texts.aboutTitle,
      texts.aboutBody,
      texts.aboutClosing,
      texts.shippingBody,
    )
    .run();
}
