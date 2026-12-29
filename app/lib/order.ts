import { type Pricing, currentPrice } from "./price";
import type { Availability, Place } from "./product-rules";

export const MAX_QUANTITY = 99;
/** El tamaño del catálogo: un pedido no puede tener más productos. */
export const MAX_ORDER_LINES = 300;
/** Un id más largo no es de un producto. */
export const MAX_ID_DIGITS = 9;

/** Un producto del pedido, como lo vio el cliente. */
export interface OrderLine {
  id: number;
  name: string;
  quantity: number;
  /** El último precio que vio, ya con su descuento. Nunca se usa para sumar. */
  price: number;
}

export type Order = readonly OrderLine[];

/** Un producto como está hoy en la tienda. */
export interface OrderProduct extends Pricing {
  id: number;
  slug: string;
  name: string;
  place: Place;
  photo: string;
  availability: Availability;
}

export interface ReviewedLine {
  line: OrderLine;
  /** Nulo si ya no está en la tienda. */
  product: OrderProduct | null;
  isAvailable: boolean;
  /** Lo que vale la línea hoy; 0 si no está disponible. */
  amount: number;
}

function clampQuantity(quantity: number): number {
  return Math.min(Math.max(quantity, 1), MAX_QUANTITY);
}

/** Suma la cantidad si el producto ya está, sin repetir la línea. */
export function addToOrder(order: Order, added: OrderLine): Order {
  const existing = order.find(({ id }) => id === added.id);
  const quantity = clampQuantity((existing?.quantity ?? 0) + added.quantity);
  const line = { ...added, quantity };
  return existing
    ? order.map((other) => (other === existing ? line : other))
    : [...order, line];
}

export function setQuantity(order: Order, id: number, quantity: number): Order {
  return order.map((line) =>
    line.id === id ? { ...line, quantity: clampQuantity(quantity) } : line,
  );
}

export function removeFromOrder(order: Order, id: number): Order {
  return order.filter((line) => line.id !== id);
}

export function countUnits(order: Order): number {
  return order.reduce((units, { quantity }) => units + quantity, 0);
}

function isOrderLine(value: unknown): value is OrderLine {
  if (typeof value !== "object" || value === null) return false;
  const { id, name, quantity, price } = value as Record<string, unknown>;
  return (
    typeof id === "number" &&
    Number.isInteger(id) &&
    id > 0 &&
    id < 10 ** MAX_ID_DIGITS &&
    typeof name === "string" &&
    typeof quantity === "number" &&
    Number.isInteger(quantity) &&
    quantity === clampQuantity(quantity) &&
    Number.isInteger(price)
  );
}

/** El pedido guardado. Un contenido que no se entiende es un pedido vacío. */
export function parseOrder(text: string | null): Order {
  if (text === null) return [];
  try {
    const lines: unknown = JSON.parse(text);
    if (!Array.isArray(lines) || !lines.every(isOrderLine)) return [];
    const isRepeated = new Set(lines.map(({ id }) => id)).size < lines.length;
    return isRepeated ? [] : lines.slice(0, MAX_ORDER_LINES);
  } catch {
    // No es JSON: otra persona o programa cambió lo guardado.
    return [];
  }
}

/** Cruza el pedido con los productos de hoy. */
export function reviewOrder(
  order: Order,
  products: readonly OrderProduct[],
): ReviewedLine[] {
  const byId = new Map(products.map((product) => [product.id, product]));
  return order.map((line) => {
    const product = byId.get(line.id) ?? null;
    const isAvailable = product !== null && product.availability !== "sold_out";
    const amount = isAvailable ? currentPrice(product) * line.quantity : 0;
    return { line, product, isAvailable, amount };
  });
}

/** Si el cliente vería lo mismo: disponibilidad, nombre y valor de cada uno. */
export function isSameReview(
  one: readonly ReviewedLine[],
  other: readonly ReviewedLine[],
): boolean {
  const seen = (lines: readonly ReviewedLine[]) =>
    JSON.stringify(
      lines.map(({ product, amount }) => [
        product?.name,
        product?.availability,
        amount,
      ]),
    );
  return seen(one) === seen(other);
}

/** Lo que se puede pedir hoy. */
export function orderTotals(lines: readonly ReviewedLine[]): {
  units: number;
  total: number;
} {
  const available = lines.filter(({ isAvailable }) => isAvailable);
  return {
    units: countUnits(available.map(({ line }) => line)),
    total: available.reduce((total, { amount }) => total + amount, 0),
  };
}

/** El precio anterior de cada producto disponible que cambió, por su id. */
export function changedPrices(
  lines: readonly ReviewedLine[],
): Record<number, number> {
  const changed: Record<number, number> = {};
  for (const { line, product, isAvailable } of lines) {
    if (product && isAvailable && currentPrice(product) !== line.price) {
      changed[line.id] = line.price;
    }
  }
  return changed;
}

/** El pedido con los precios de hoy, para no avisar dos veces lo mismo. */
export function withCurrentPrices(
  order: Order,
  products: readonly OrderProduct[],
): Order {
  return reviewOrder(order, products).map(({ line, product, isAvailable }) =>
    product && isAvailable
      ? { ...line, name: product.name, price: currentPrice(product) }
      : line,
  );
}
