import { useId, useState } from "react";
import {
  type Order,
  type OrderProduct,
  orderTotals,
  removeFromOrder,
  reviewOrder,
  setQuantity,
} from "../lib/order";
import {
  type Customer,
  orderMessage,
  validateCustomer,
} from "../lib/order-message";
import { useFocusFirstError } from "../lib/use-focus-first-error";
import { updateOrder } from "../lib/use-order";
import { useSendOrder } from "../lib/use-send-order";
import { CustomerFields } from "./customer-fields";
import { ClearOrder } from "./clear-order";
import { MessagePreview } from "./message-preview";
import { OrderLine } from "./order-line";
import { OrderSummary } from "./order-summary";

interface OrderReviewProps {
  order: Order;
  products: OrderProduct[];
  previousPrices: Record<number, number>;
  whatsapp: string | null;
  customer: Customer;
  onCustomer: (customer: Customer) => void;
}

/** El botón que tenía el foco ya no está: el foco pasa al título. */
function focusTitle(): void {
  document.querySelector<HTMLElement>(".order h1")?.focus();
}

/** Los productos del pedido con sus precios de hoy, y cómo enviarlo. */
export function OrderReview({
  order,
  products,
  previousPrices,
  whatsapp,
  customer,
  onCustomer,
}: OrderReviewProps) {
  const formId = useId();
  const [attempts, setAttempts] = useState(0);
  const form = useFocusFirstError(attempts);
  const { status, send } = useSendOrder({
    order,
    shown: products,
    customer,
  });
  const reviewed = reviewOrder(order, products);
  const totals = orderTotals(reviewed);
  const isOpen = whatsapp !== null;
  const canSend = isOpen && totals.units > 0;
  const errors = validateCustomer(customer);
  const isComplete = Object.keys(errors).length === 0;
  const check = () => {
    setAttempts(attempts + 1);
    return isComplete;
  };
  const remove = (id: number) => {
    updateOrder((current) => removeFromOrder(current, id));
    focusTitle();
  };
  return (
    <div className="order-columns">
      <div className="order-main">
        <ul className="order-lines">
          {reviewed.map((entry) => {
            const { id } = entry.line;
            return (
              <OrderLine
                key={id}
                reviewed={entry}
                previousPrice={previousPrices[id]}
                onQuantity={(quantity) =>
                  updateOrder((current) => setQuantity(current, id, quantity))
                }
                onRemove={() => remove(id)}
              />
            );
          })}
        </ul>
        <ClearOrder onEmptied={focusTitle} />
        {canSend && (
          <form
            id={formId}
            ref={form}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (status === "checking" || !check()) return;
              void send();
            }}
          >
            <CustomerFields
              customer={customer}
              errors={attempts > 0 ? errors : {}}
              onChange={onCustomer}
            />
          </form>
        )}
      </div>
      <div className="order-side">
        <OrderSummary
          {...totals}
          isOpen={isOpen}
          status={status}
          formId={formId}
        />
        {canSend && (
          <MessagePreview
            message={orderMessage(reviewed, {
              ...customer,
              name: customer.name.trim() || "[tu nombre]",
              city: customer.city.trim() || "[tu ciudad]",
            })}
            onCheck={check}
          />
        )}
      </div>
    </div>
  );
}
