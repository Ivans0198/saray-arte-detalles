import type { Pricing } from "./price";

export const PLACES = ["Medellín", "Guatapé", "Comuna 13"] as const;
export const AVAILABILITIES = [
  "in_stock",
  "made_to_order",
  "sold_out",
] as const;
export const BADGES = ["Pintado a mano", "Nuevo"] as const;

export type Place = (typeof PLACES)[number];
export type Availability = (typeof AVAILABILITIES)[number];
export type Badge = (typeof BADGES)[number];

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  in_stock: "En existencia",
  made_to_order: "Por encargo",
  sold_out: "Agotado",
};

/** El lugar como se lee en el detalle, para quien no conoce la zona. */
export const PLACE_ADDRESSES: Record<Place, string> = {
  Medellín: "Medellín, Antioquia",
  Guatapé: "Guatapé, Antioquia",
  "Comuna 13": "Comuna 13, Medellín",
};

export const MAX_NAME_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const MAX_DETAIL_LENGTH = 120;
export const MAX_TOP_PRODUCTS = 4;
/** Lo que envía una casilla marcada. Sin marcar, no envía nada. */
export const CHECKED = "1";

export interface ProductValues extends Pricing {
  name: string;
  description: string;
  material: string;
  size: string;
  place: Place;
  categoryId: number;
  availability: Availability;
  badge: Badge | null;
  /** La pieza de la semana de la portada: una sola. */
  isWeekly: boolean;
  /** En «Los más pedidos» de la portada: hasta MAX_TOP_PRODUCTS. */
  isTop: boolean;
}

/** Lo que llega del formulario: todo es texto. */
export type ProductInput = Record<keyof ProductValues, string>;
export type ProductErrors = Partial<
  Record<keyof ProductValues | "photos", string>
>;
export type ProductValidation =
  { ok: true; values: ProductValues } | { ok: false; errors: ProductErrors };

const PLAIN_NUMBER = /^\d+$/;
const THOUSANDS_WITH_DOTS = /^[1-9]\d{0,2}(\.\d{3})+$/;

/** Lee pesos enteros mayores que cero: «18.000», «18000» o «$18.000». */
export function parsePrice(text: string): number | null {
  const digits = text.trim().replace(/^\$\s*/, "");
  if (!PLAIN_NUMBER.test(digits) && !THOUSANDS_WITH_DOTS.test(digits)) {
    return null;
  }
  const pesos = Number(digits.replaceAll(".", ""));
  return pesos > 0 && Number.isSafeInteger(pesos) ? pesos : null;
}

type Field<T> = { value: T } | { error: string };

function textField(text: string, limit: number): Field<string> {
  // El formulario envía cada salto de línea como dos caracteres.
  const value = text.replaceAll("\r\n", "\n").trim();
  return value.length > limit
    ? { error: `Usa ${limit} caracteres o menos.` }
    : { value };
}

function nameField(text: string): Field<string> {
  return text.trim() === ""
    ? { error: "Escribe el nombre." }
    : textField(text, MAX_NAME_LENGTH);
}

function choiceField<T extends string>(
  text: string,
  choices: readonly T[],
  error: string,
): Field<T> {
  const value = choices.find((choice) => choice === text);
  return value === undefined ? { error } : { value };
}

function categoryField(text: string): Field<number> {
  const value = PLAIN_NUMBER.test(text) ? Number(text) : 0;
  return value > 0 && Number.isSafeInteger(value)
    ? { value }
    : { error: "Elige una categoría." };
}

function priceField(text: string): Field<number> {
  const value = parsePrice(text);
  return value === null
    ? { error: "Escribe el precio en pesos, por ejemplo 18.000." }
    : { value };
}

function discountField(
  text: string,
  price: Field<number>,
): Field<number | null> {
  if (text.trim() === "") return { value: null };
  const discount = priceField(text);
  if ("error" in discount || "error" in price) return discount;
  return discount.value < price.value
    ? discount
    : { error: "El descuento tiene que ser menor que el precio." };
}

/** Revisa todos los campos y devuelve el producto limpio, o cada error. */
export function validateProduct(input: ProductInput): ProductValidation {
  const price = priceField(input.price);
  const fields: { [K in keyof ProductValues]: Field<ProductValues[K]> } = {
    name: nameField(input.name),
    description: textField(input.description, MAX_DESCRIPTION_LENGTH),
    material: textField(input.material, MAX_DETAIL_LENGTH),
    size: textField(input.size, MAX_DETAIL_LENGTH),
    place: choiceField(input.place, PLACES, "Elige un lugar."),
    categoryId: categoryField(input.categoryId),
    availability: choiceField(
      input.availability,
      AVAILABILITIES,
      "Elige la disponibilidad.",
    ),
    badge:
      input.badge === ""
        ? { value: null }
        : choiceField(input.badge, BADGES, "Elige una etiqueta de la lista."),
    price,
    discountPrice: discountField(input.discountPrice, price),
    isWeekly: { value: input.isWeekly === CHECKED },
    isTop: { value: input.isTop === CHECKED },
  };
  const errors: ProductErrors = Object.fromEntries(
    Object.entries(fields).flatMap(([name, field]) =>
      "error" in field ? [[name, field.error]] : [],
    ),
  );
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const values = Object.fromEntries(
    Object.entries(fields).flatMap(([name, field]) =>
      "value" in field ? [[name, field.value]] : [],
    ),
    // Sin errores están todos los campos, cada uno con el tipo que fija `fields`.
  ) as unknown as ProductValues;
  return { ok: true, values };
}
