import { formatCop } from "../lib/price";
import type { SendStatus } from "../lib/use-send-order";
import { WhatsappIcon } from "./whatsapp-icon";

interface OrderSummaryProps {
  units: number;
  total: number;
  /** Si la tienda tiene un WhatsApp al que enviarlo. */
  isOpen: boolean;
  status: SendStatus;
  /** El formulario que envía el botón. */
  formId: string;
}

const PROBLEMS: Partial<Record<SendStatus, string>> = {
  changed: "Tu pedido cambió. Revísalo y vuelve a enviarlo.",
  offline:
    "No pudimos comprobar tu pedido. Revisa tu conexión y vuelve a enviarlo.",
};

function Send({
  status,
  formId,
}: Pick<OrderSummaryProps, "status" | "formId">) {
  const isChecking = status === "checking";
  return (
    <>
      <div role="alert">
        {PROBLEMS[status] && (
          <p className="order-summary-notice">{PROBLEMS[status]}</p>
        )}
      </div>
      <button
        type="submit"
        form={formId}
        className="button button-yellow"
        // Con `disabled`, quien usa el teclado perdería su lugar.
        aria-disabled={isChecking}
      >
        <WhatsappIcon />
        {isChecking ? "Comprobando…" : "Enviar pedido por WhatsApp"}
      </button>
      <div role="status">
        {status === "opened" && (
          <p className="order-summary-notice">
            Abrimos WhatsApp con tu pedido. Cuando lo envíes allí, puedes
            vaciarlo aquí.
          </p>
        )}
      </div>
      <p className="order-summary-note">
        Todavía no cobramos en la página: el pago se coordina por WhatsApp con
        Saray Arte &amp; Detalles.
      </p>
    </>
  );
}

/** Cuánto vale lo que se puede pedir hoy, y el botón para enviarlo. */
export function OrderSummary({
  units,
  total,
  isOpen,
  status,
  formId,
}: OrderSummaryProps) {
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
      {!isOpen && (
        <p className="order-summary-notice">
          Por ahora la tienda no recibe pedidos. El tuyo sigue aquí.
        </p>
      )}
      {isOpen && units === 0 && (
        <p className="order-summary-notice">
          Nada de tu pedido está disponible hoy.
        </p>
      )}
      {isOpen && units > 0 && <Send status={status} formId={formId} />}
    </section>
  );
}
