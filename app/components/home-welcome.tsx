import { Link } from "react-router";
import { GREETING, whatsappUrl } from "../lib/order-message";
import type { StoreProduct } from "../lib/products.server";
import type { StoreTexts } from "../lib/store-text-rules";
import { Flower } from "./logo";
import { Paragraphs } from "./paragraphs";
import { Price } from "./price";
import { WhatsappIcon } from "./whatsapp-icon";

interface WelcomeProps {
  texts: StoreTexts;
  weekly: StoreProduct | null;
  whatsapp: string | null;
}

/** La foto de la pieza de la semana, o una fija si no hay ninguna. */
function WeeklyPiece({ product }: { product: StoreProduct | null }) {
  if (product === null) {
    return (
      <div className="weekly">
        <img
          className="hero-photo"
          src="/fotos/imanes-guitarra-medellin.jpg"
          alt="Imanes en forma de guitarra de Medellín"
        />
      </div>
    );
  }
  return (
    <div className="weekly">
      <img className="hero-photo" src={product.photo} alt="" />
      <Link to={`/tienda/${product.slug}`} className="weekly-card">
        <span className="weekly-label">Pieza de la semana</span>
        <span className="weekly-name">{product.name}</span>
        <Price price={product.price} discountPrice={product.discountPrice} />
      </Link>
    </div>
  );
}

export function Welcome({ texts, weekly, whatsapp }: WelcomeProps) {
  return (
    <section className="container hero">
      <div className="hero-text">
        <p className="eyebrow">
          <svg viewBox="0 0 40 40" width="26" height="26" aria-hidden="true">
            <Flower x={20} y={20} scale={1.2} />
          </svg>
          Pintado a mano en Antioquia
        </p>
        <h1>{texts.welcomeTitle}</h1>
        <p className="tagline">{texts.welcomeTagline}</p>
        <Paragraphs text={texts.welcomeBody} />
        <div className="hero-actions">
          <Link className="button button-primary" to="/tienda">
            Ver la tienda
          </Link>
          {whatsapp !== null && (
            <a
              className="button button-outline"
              href={whatsappUrl(whatsapp, GREETING)}
            >
              <WhatsappIcon />
              Escríbenos por WhatsApp
            </a>
          )}
        </div>
      </div>
      <WeeklyPiece product={weekly} />
    </section>
  );
}
