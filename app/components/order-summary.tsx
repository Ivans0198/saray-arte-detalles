import { formatCop } from "../lib/price";

/** Cuántos productos se pueden pedir hoy y cuánto valen. */
export function OrderSummary({
  units,
  total,
}: {
  units: number;
  total: number;
}) {
  return (
    <section className="order-summary" aria-labelledby="summary-title">
      <h2 id="summary-title">Resumen</h2>
      <dl aria-live="polite">
        <div>
          <dt>Productos ({units})</dt>
          <dd>{formatCop(total)}</dd>
        </div>
        <div>
          <dt>Envío</dt>
          <dd>Por acordar</dd>
        </div>
        <div className="order-summary-total">
          <dt>Total</dt>
          <dd>{formatCop(total)}</dd>
        </div>
      </dl>
    </section>
  );
}
