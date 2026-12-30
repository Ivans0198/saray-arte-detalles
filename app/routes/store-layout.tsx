import { Link, Outlet, type ShouldRevalidateFunctionArgs } from "react-router";
import type { Route } from "./+types/store-layout";
import { Logo } from "../components/logo";
import { StoreContact } from "../components/store-contact";
import { StoreMenu } from "../components/store-menu";
import { OrderLink } from "../components/order-link";
import { WhatsappIcon } from "../components/whatsapp-icon";
import { getContact } from "../lib/contact.server";
import { GREETING, whatsappUrl } from "../lib/order-message";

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
        <StoreMenu />
        <Link to="/" className="header-logo">
          <Logo />
        </Link>
        <div className="header-actions">
          <OrderLink />
          {contact.whatsapp !== null && (
            <a
              className="button button-whatsapp header-whatsapp"
              href={whatsappUrl(contact.whatsapp, GREETING)}
            >
              <WhatsappIcon />
              WhatsApp
            </a>
          )}
        </div>
      </header>
      <div aria-hidden="true" className="ribbon" />
      <main>
        <Outlet />
      </main>
      <footer className="footer">
        <div aria-hidden="true" className="ribbon" />
        <div className="container footer-content">
          <div className="footer-top">
            <Logo className="footer-logo" />
            <nav aria-label="Pie de página" className="footer-nav">
              <Link to="/tienda">Tienda</Link>
              <Link to="/#nosotros">Nosotros</Link>
              <Link to="/#contacto">Contacto</Link>
            </nav>
          </div>
          <StoreContact contact={contact} />
          <p>© 2026 Saray Arte &amp; Detalles · Medellín, Colombia</p>
        </div>
      </footer>
    </>
  );
}
