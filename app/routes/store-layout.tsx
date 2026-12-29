import {
  Link,
  NavLink,
  Outlet,
  type ShouldRevalidateFunctionArgs,
} from "react-router";
import type { Route } from "./+types/store-layout";
import { Logo } from "../components/logo";
import { StoreContact } from "../components/store-contact";
import { OrderLink } from "../components/order-link";
import { getContact } from "../lib/contact.server";

export async function loader({ context }: Route.LoaderArgs) {
  return { contact: await getContact(context.env.DB) };
}

/**
 * Volver a consultar los precios de la misma página no pide el contacto otra
 * vez: sin conexión, esa solicitud cambiaría toda la página por un error.
 */
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs): boolean {
  return currentUrl.href !== nextUrl.href && defaultShouldRevalidate;
}

export default function StoreLayout({ loaderData }: Route.ComponentProps) {
  const { contact } = loaderData;
  return (
    <>
      <p className="announcement">
        Envíos a toda Colombia ·{" "}
        {contact.whatsapp !== null && "Pide fácil por WhatsApp · "}
        Hecho a mano en Antioquia
      </p>
      <header className="container header">
        <Link to="/" className="header-logo">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="nav">
          <NavLink to="/" end>
            Inicio
          </NavLink>
          <NavLink to="/tienda">Tienda</NavLink>
          <OrderLink />
        </nav>
      </header>
      <div aria-hidden="true" className="ribbon" />
      <main>
        <Outlet />
      </main>
      <footer className="footer">
        <div aria-hidden="true" className="ribbon" />
        <div className="container footer-content">
          <Logo className="footer-logo" />
          <StoreContact contact={contact} />
          <p>© 2026 Saray Arte &amp; Detalles · Medellín, Colombia</p>
        </div>
      </footer>
    </>
  );
}
