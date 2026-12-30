import type { ReviewedLine } from "./order";
import { orderTotals } from "./order";
import { formatCop } from "./price";

/** Con lo que empieza un chat que no es un pedido. */
export const GREETING = "¡Hola, Saray Arte & Detalles! Tengo una pregunta.";
export const MAX_CUSTOMER_LENGTH = 80;
export const MAX_NOTES_LENGTH = 300;

/** Lo que escribe el cliente. Nunca se envía a la tienda: va en el mensaje. */
export interface Customer {
  name: string;
  city: string;
  notes: string;
}

export type CustomerErrors = Partial<Record<keyof Customer, string>>;

export function validateCustomer({ name, city }: Customer): CustomerErrors {
  return {
    ...(name.trim() ? {} : { name: "Escribe tu nombre." }),
    ...(city.trim() ? {} : { city: "Escribe tu ciudad." }),
  };
}

function describe({ line, product }: ReviewedLine): string {
  const mark =
    product?.availability === "made_to_order" ? " (por encargo)" : "";
  return `• ${line.quantity} × ${product?.name ?? line.name}${mark}`;
}

/** El pedido como llega a la tienda, solo con lo que se puede pedir hoy. */
export function orderMessage(
  reviewed: readonly ReviewedLine[],
  customer?: Customer,
): string {
  const lines = [
    "¡Hola, Saray Arte & Detalles! Quiero hacer este pedido:",
    ...reviewed.filter(({ isAvailable }) => isAvailable).map(describe),
    `Total: ${formatCop(orderTotals(reviewed).total)}`,
  ];
  if (customer) {
    const { name, city, notes } = customer;
    lines.push(`Nombre: ${name.trim()} · Ciudad: ${city.trim()}`);
    if (notes.trim()) lines.push(`Notas: ${notes.trim()}`);
  }
  return lines.join("\n");
}

/** La dirección que abre un chat con la tienda y el mensaje ya escrito. */
export function whatsappUrl(whatsapp: string, message: string): string {
  // El límite de un campo puede partir un emoji, y medio emoji no se puede
  // escribir en una dirección.
  const text = encodeURIComponent(message.replace(/\p{Surrogate}/gu, ""));
  return `https://wa.me/${whatsapp}?text=${text}`;
}
