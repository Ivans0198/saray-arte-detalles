import { Link, NavLink, Outlet } from "react-router";
import { Logo } from "../components/logo";

export default function StoreLayout() {
  return (
    <>
      <p className="announcement">
        Envíos a toda Colombia · Pide fácil por WhatsApp · Hecho a mano en
        Antioquia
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
          <p>© 2026 Saray Arte &amp; Detalles · Medellín, Colombia</p>
        </div>
      </footer>
    </>
  );
}
