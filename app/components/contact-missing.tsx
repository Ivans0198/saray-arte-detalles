import "../styles/contact.css";
import { Link } from "react-router";

/** Sin WhatsApp no llega ningún pedido: se dice al entrar al panel. */
export function ContactMissing() {
  return (
    <div className="contact-missing">
      <p>Falta el WhatsApp: la tienda todavía no puede recibir pedidos.</p>
      <Link to="/admin/contacto">Agregar el WhatsApp</Link>
    </div>
  );
}
