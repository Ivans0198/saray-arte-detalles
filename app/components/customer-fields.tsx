import {
  type Customer,
  type CustomerErrors,
  MAX_CUSTOMER_LENGTH,
  MAX_NOTES_LENGTH,
} from "../lib/order-message";
import { FormField } from "./form-field";

interface CustomerFieldsProps {
  customer: Customer;
  errors: CustomerErrors;
  onChange: (customer: Customer) => void;
}

/** Los datos del cliente. Van en el mensaje y no se guardan en la tienda. */
export function CustomerFields({
  customer,
  errors,
  onChange,
}: CustomerFieldsProps) {
  const field = (name: keyof Customer) => ({
    name,
    value: customer[name],
    onChange: (event: { target: { value: string } }) =>
      onChange({ ...customer, [name]: event.target.value }),
  });
  return (
    <div className="customer-fields">
      <h2>Tus datos para el envío</h2>
      <FormField label="Nombre" error={errors.name}>
        {(control) => (
          <input
            {...control}
            {...field("name")}
            autoComplete="name"
            maxLength={MAX_CUSTOMER_LENGTH}
          />
        )}
      </FormField>
      <FormField label="Ciudad" error={errors.city}>
        {(control) => (
          <input
            {...control}
            {...field("city")}
            autoComplete="address-level2"
            maxLength={MAX_CUSTOMER_LENGTH}
          />
        )}
      </FormField>
      <div className="customer-notes">
        <FormField label="Notas para tu pedido (opcional)">
          {(control) => (
            <textarea
              {...control}
              {...field("notes")}
              rows={3}
              maxLength={MAX_NOTES_LENGTH}
              placeholder="Es para regalo, quiero un nombre grabado…"
            />
          )}
        </FormField>
      </div>
    </div>
  );
}
