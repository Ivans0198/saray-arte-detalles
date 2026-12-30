import { isEmail, readPhone } from "./contact-rules";
import { whatsappUrl } from "./order-message";

export const TOPIC_LABELS = {
  order: "Un pedido",
  custom: "Un detalle personalizado",
  wholesale: "Un pedido para mi empresa",
  other: "Otra pregunta",
} as const;

export type Topic = keyof typeof TOPIC_LABELS;
export const TOPICS = Object.keys(TOPIC_LABELS) as Topic[];

export const MAX_SENDER_LENGTH = 80;
export const MAX_BODY_LENGTH = 1000;
/** Lo que envía la casilla de la autorización. */
export const AGREED = "1";

/** A dónde se le responde. El número va solo con dígitos, como en wa.me. */
export interface ReplyAddress {
  replyKind: "whatsapp" | "email";
  replyTo: string;
}

export interface ContactMessage extends ReplyAddress {
  name: string;
  topic: Topic;
  body: string;
}

/** Lo que llega del formulario: todo es texto. */
export interface MessageInput {
  name: string;
  /** Correo o WhatsApp. */
  reply: string;
  topic: string;
  body: string;
  consent: string;
}

export type MessageErrors = Partial<Record<keyof MessageInput, string>>;
export type MessageValidation =
  { ok: true; message: ContactMessage } | { ok: false; errors: MessageErrors };

/** Cómo terminó un envío. */
export type MessageResult =
  | { kind: "sent" }
  | { kind: "invalid"; errors: MessageErrors; input: MessageInput }
  | { kind: "limited"; input: MessageInput }
  | { kind: "failed"; input?: MessageInput };

export const EMPTY_MESSAGE_INPUT: MessageInput = {
  name: "",
  reply: "",
  topic: "order",
  body: "",
  consent: "",
};

export function readMessageInput(form: FormData): MessageInput {
  const text = (name: keyof MessageInput) => String(form.get(name) ?? "");
  return {
    name: text("name"),
    reply: text("reply"),
    topic: text("topic"),
    body: text("body"),
    consent: text("consent"),
  };
}

function readReply(text: string): ReplyAddress | null {
  if (isEmail(text)) return { replyKind: "email", replyTo: text };
  const phone = readPhone(text);
  return phone === null ? null : { replyKind: "whatsapp", replyTo: phone };
}

function textError(text: string, missing: string, limit: number) {
  if (text === "") return missing;
  return text.length > limit ? `Usa ${limit} caracteres o menos.` : null;
}

/** Revisa el formulario y devuelve el mensaje limpio, o el error de cada campo. */
export function validateMessage(input: MessageInput): MessageValidation {
  const name = input.name.trim();
  // El formulario envía cada salto de línea como dos caracteres.
  const body = input.body.replaceAll("\r\n", "\n").trim();
  const reply = readReply(input.reply.trim());
  const topic = TOPICS.find((one) => one === input.topic);
  const found: Record<keyof MessageInput, string | null> = {
    name: textError(name, "Escribe tu nombre.", MAX_SENDER_LENGTH),
    reply: reply
      ? null
      : "Escribe un correo, o un celular como 300 123 4567. Si no es de Colombia, con + y el código del país.",
    topic: topic ? null : "Elige un tema.",
    body: textError(body, "Escribe tu mensaje.", MAX_BODY_LENGTH),
    consent:
      input.consent === AGREED
        ? null
        : "Marca la casilla para poder responderte.",
  };
  const errors: MessageErrors = Object.fromEntries(
    Object.entries(found).filter(([, error]) => error !== null),
  );
  return Object.keys(errors).length > 0 || !reply || !topic
    ? { ok: false, errors }
    : { ok: true, message: { ...reply, name, topic, body } };
}

/** Abre la respuesta: un chat de WhatsApp o un correo, según lo que dejó. */
export function replyUrl({
  name,
  replyKind,
  replyTo,
}: Pick<ContactMessage, "name" | "replyKind" | "replyTo">): string {
  const greeting = `Hola, ${name}. Te escribimos de Saray Arte & Detalles por tu mensaje.`;
  if (replyKind === "whatsapp") return whatsappUrl(replyTo, greeting);
  const subject = encodeURIComponent("Tu mensaje a Saray Arte & Detalles");
  return `mailto:${encodeURI(replyTo)}?subject=${subject}`;
}
