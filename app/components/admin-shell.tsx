import "../styles/admin.css";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import {
  Form,
  Link,
  NavLink,
  useLocation,
  useRouteLoaderData,
} from "react-router";
import type { loader as layoutLoader } from "../routes/admin-layout";
import { Logo } from "./logo";

interface AdminShellProps {
  email: string;
  children: ReactNode;
}

function Unread({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="admin-unread">
      {count}
      <span className="visually-hidden"> sin leer</span>
    </span>
  );
}

/** El marco de cada pantalla del panel. En celular, el menú se despliega. */
export function AdminShell({ email, children }: AdminShellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();
  const layout = useRouteLoaderData<typeof layoutLoader>("routes/admin-layout");
  const unread = layout?.unread ?? 0;
  // Crear y editar un producto también es estar en Productos.
  const isInProducts =
    pathname === "/admin" || pathname.startsWith("/admin/productos/");
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => setIsOpen(false);

  function closeWithEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || !isOpen) return;
    close();
    toggle.current?.focus();
  }

  return (
    <div className="admin-shell">
      <header className="admin-side" onKeyDown={closeWithEscape}>
        <div className="admin-brand">
          <Logo />
          <p>Panel de administración</p>
        </div>
        <button
          ref={toggle}
          type="button"
          className="admin-toggle"
          aria-expanded={isOpen}
          aria-controls="admin-menu"
          onClick={() => setIsOpen(!isOpen)}
        >
          Menú
          <Unread count={unread} />
        </button>
        <div
          id="admin-menu"
          className={isOpen ? "admin-menu is-open" : "admin-menu"}
        >
          <nav aria-label="Administración">
            <Link
              to="/admin"
              aria-current={isInProducts ? "page" : undefined}
              onClick={close}
            >
              Productos
            </Link>
            <NavLink to="/admin/categorias" onClick={close}>
              Categorías
            </NavLink>
            <NavLink to="/admin/textos" onClick={close}>
              Portada y textos
            </NavLink>
            <NavLink to="/admin/mensajes" onClick={close}>
              Mensajes
              <Unread count={unread} />
            </NavLink>
            <NavLink to="/admin/contacto" onClick={close}>
              Contacto
            </NavLink>
            <Link to="/tienda" className="admin-store-link">
              Ver la tienda<span aria-hidden="true">&nbsp;↗</span>
            </Link>
          </nav>
          <Form method="post" action="/admin/salir" className="admin-account">
            <p>{email}</p>
            <NavLink to="/admin/cuenta" onClick={close}>
              Cambiar contraseña
            </NavLink>
            <button>Cerrar sesión</button>
          </Form>
        </div>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
