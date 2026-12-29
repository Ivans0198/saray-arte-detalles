import "../styles/quantity-field.css";
import { MAX_QUANTITY } from "../lib/order";

interface QuantityFieldProps {
  /** El producto, para saber de cuál es cada cantidad. */
  name: string;
  value: number;
  onChange: (value: number) => void;
}

/** La cantidad, con un botón para quitar uno y otro para agregar uno. */
export function QuantityField({ name, value, onChange }: QuantityFieldProps) {
  const step = (label: string, sign: string, next: number) => {
    const isLimit = next < 1 || next > MAX_QUANTITY;
    return (
      <button
        type="button"
        aria-label={label}
        // Con `disabled`, quien usa el teclado perdería su lugar.
        aria-disabled={isLimit}
        onClick={() => !isLimit && onChange(next)}
      >
        {sign}
      </button>
    );
  };
  return (
    <div className="quantity" role="group" aria-label={`Cantidad de ${name}`}>
      {step("Quitar uno", "−", value - 1)}
      <output>{value}</output>
      {step("Agregar uno", "+", value + 1)}
    </div>
  );
}
