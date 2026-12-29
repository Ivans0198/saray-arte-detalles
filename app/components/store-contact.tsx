import "../styles/contact.css";
import { type Contact, formatWhatsapp } from "../lib/contact-rules";

/** Los datos de contacto que existen, cada uno con su enlace. */
export function StoreContact({ contact }: { contact: Contact }) {
  const { whatsapp, instagram, email } = contact;
  const links = [
    whatsapp && {
      label: "WhatsApp",
      text: formatWhatsapp(whatsapp),
      href: `https://wa.me/${whatsapp}`,
    },
    instagram && {
      label: "Instagram",
      text: `@${instagram}`,
      href: `https://www.instagram.com/${instagram}/`,
    },
    email && { label: "Correo", text: email, href: `mailto:${email}` },
  ].filter((link) => link !== null && link !== "");
  if (links.length === 0) return null;
  return (
    <ul className="store-contact" aria-label="Contacto">
      {links.map(({ label, text, href }) => (
        <li key={label}>
          <a href={href}>
            <strong>{label}</strong> {text}
          </a>
        </li>
      ))}
    </ul>
  );
}
