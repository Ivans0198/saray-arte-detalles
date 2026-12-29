export interface Pricing {
  price: number;
  discountPrice: number | null;
}

export interface PriceView {
  current: string;
  /** El precio anterior, para mostrarlo tachado. */
  previous: string | null;
}

/** Los pesos con puntos de miles: 18.000. */
export function formatThousands(pesos: number): string {
  // A mano y no con Intl: el espacio y el separador que pone Intl cambian
  // entre versiones de ICU, y el servidor y el navegador no usan la misma.
  return String(pesos).replace(/\B(?=(\d{3})+$)/g, ".");
}

export function formatCop(pesos: number): string {
  return `$${formatThousands(pesos)}`;
}

/** Lo que paga el cliente hoy. */
export function currentPrice({ price, discountPrice }: Pricing): number {
  return discountPrice ?? price;
}

export function priceView({ price, discountPrice }: Pricing): PriceView {
  if (discountPrice === null) {
    return { current: formatCop(price), previous: null };
  }
  return { current: formatCop(discountPrice), previous: formatCop(price) };
}
