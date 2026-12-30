import type { ReactNode } from "react";
import { type Contact, formatWhatsapp } from "../lib/contact-rules";
import { GREETING, whatsappUrl } from "../lib/order-message";
import type { StoreTexts } from "../lib/store-text-rules";
import { Paragraphs } from "./paragraphs";
import { StoreContact } from "./store-contact";
import { WhatsappIcon } from "./whatsapp-icon";

const STEPS = [
  {
    title: "Elige tus detalles",
    text: "Agrega a tu pedido las piezas que te gusten, con la cantidad que quieras.",
  },
  {
    title: "Envía tu pedido por WhatsApp",
    text: "Con un toque se abre el chat con la lista de productos y el total ya escritos.",
  },
  {
    title: "Paga y recibe",
    text: "Saray Arte & Detalles te confirma disponibilidad, forma de pago y envío en el mismo chat.",
  },
];

function LineIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface AdvantageProps {
  icon: ReactNode;
  title: string;
  text: string;
}

function Advantage({ icon, title, text }: AdvantageProps) {
  return (
    <li>
      <span className="advantage-icon">{icon}</span>
      <p>
        <strong>{title}</strong>
        {text}
      </p>
    </li>
  );
}

export function Advantages({ isOpen }: { isOpen: boolean }) {
  return (
    <section className="home-sand" aria-label="Por qué comprar aquí">
      <ul className="container advantages">
        <Advantage
          icon={
            <LineIcon path="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z" />
          }
          title="Hecho a mano"
          text="Piezas de artesanos de la región"
        />
        <Advantage
          icon={
            <LineIcon path="M3 7h11v9H3zM14 10h4l3 3v3h-7zM5.4 18a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M15.4 18a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0" />
          }
          title="Envíos nacionales"
          text="Empacado con cuidado para regalo"
        />
        {isOpen && (
          <Advantage
            icon={<WhatsappIcon />}
            title="Pago por WhatsApp"
            text="Coordinas el pago en el mismo chat"
          />
        )}
      </ul>
    </section>
  );
}

/** Sus pasos dependen de WhatsApp: sin él, no va. */
export function HowToBuy() {
  return (
    <section className="how-to-buy" aria-labelledby="home-how">
      <div className="container">
        <h2 id="home-how">Comprar es así de fácil</h2>
        <p className="lead">
          Sin registros ni tarjetas: tu pedido llega a Saray Arte &amp; Detalles
          por WhatsApp.
        </p>
        <ol>
          {STEPS.map(({ title, text }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function About({ texts }: { texts: StoreTexts }) {
  return (
    <section
      id="nosotros"
      className="container about"
      aria-labelledby="home-about"
    >
      <img
        src="/fotos/nosotros-taller.jpg"
        alt="Taza pintada a mano en el taller, con pinceles al fondo"
        loading="lazy"
      />
      <div>
        <p className="eyebrow">Nosotros</p>
        <h2 id="home-about">{texts.aboutTitle}</h2>
        <Paragraphs text={texts.aboutBody} />
        <p className="about-closing">{texts.aboutClosing}</p>
      </div>
    </section>
  );
}

export function ContactSection({ contact }: { contact: Contact }) {
  const { whatsapp, instagram, email } = contact;
  const canWrite = whatsapp !== null || instagram !== null || email !== null;
  return (
    <section id="contacto" className="home-sand" aria-labelledby="home-contact">
      <div className="container contact-section">
        <div>
          <h2 id="home-contact">Hablemos</h2>
          {canWrite && (
            <p className="lead">
              ¿Buscas un detalle personalizado, un pedido para tu empresa o
              tienes una pregunta? Escríbenos.
            </p>
          )}
          <p className="contact-place">Medellín, Antioquia · Colombia</p>
        </div>
        <div className="contact-channels">
          {whatsapp !== null && (
            <a
              className="contact-whatsapp"
              href={whatsappUrl(whatsapp, GREETING)}
            >
              <WhatsappIcon />
              <span>
                <strong>Comunícate con Saray Arte &amp; Detalles</strong>
                WhatsApp {formatWhatsapp(whatsapp)}
              </span>
            </a>
          )}
          <StoreContact contact={{ ...contact, whatsapp: null }} />
        </div>
      </div>
    </section>
  );
}
