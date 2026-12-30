import { NavLink } from "react-router";
import { countUnits } from "../lib/order";
import { useOrder } from "../lib/use-order";

/** El enlace a «Mi pedido», con cuántas unidades lleva. */
export function OrderLink() {
  const units = countUnits(useOrder());
  return (
    <NavLink to="/pedido" className="nav-order">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M5 8h14l-1 12H6L5 8zm4 0V6a3 3 0 0 1 6 0v2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span>
        <span className="nav-order-label">Mi pedido</span>
        {units > 0 && ` (${units})`}
      </span>
    </NavLink>
  );
}
