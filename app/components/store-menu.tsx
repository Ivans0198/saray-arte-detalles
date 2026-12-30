import type { KeyboardEvent } from "react";
import { Link, NavLink, useLocation } from "react-router";

function MenuLinks() {
  return (
    <>
      <NavLink to="/" end>
        Inicio
      </NavLink>
      <NavLink to="/tienda">Tienda</NavLink>
      <Link to="/#nosotros">Nosotros</Link>
      <Link to="/#contacto">Contacto</Link>
    </>
  );
}

function closeOnEscape(event: KeyboardEvent<HTMLDetailsElement>) {
  if (event.key !== "Escape") return;
  event.currentTarget.open = false;
  event.currentTarget.querySelector("summary")?.focus();
}

/**
 * El menú de la tienda: a la vista en pantallas anchas y detrás de un botón en
 * el celular. El CSS deja uno, y los dos funcionan sin JavaScript.
 */
export function StoreMenu() {
  const { key } = useLocation();
  return (
    <>
      <nav aria-label="Principal" className="nav nav-wide">
        <MenuLinks />
      </nav>
      {/* Al ir a otra parte empieza cerrado. */}
      <details key={key} className="nav-toggle" onKeyDown={closeOnEscape}>
        <summary aria-label="Menú">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </summary>
        <nav aria-label="Principal" className="nav nav-panel">
          <MenuLinks />
        </nav>
      </details>
    </>
  );
}
