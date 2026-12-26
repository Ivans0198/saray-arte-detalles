import { Link } from "react-router";

export function meta() {
  return [
    { title: "Saray Arte & Detalles · Artesanías colombianas" },
    {
      name: "description",
      content:
        "Artesanías y recuerdos de Medellín y Antioquia, pintados a mano.",
    },
  ];
}

export default function Home() {
  return (
    <section className="container hero">
      <div className="hero-text">
        <p className="eyebrow">Pintado a mano en Antioquia</p>
        <h1>Artesanías colombianas y recuerdos bonitos</h1>
        <p className="tagline">Un pedacito de Colombia hecho arte.</p>
        <p className="lead">
          Descubre artesanías y recuerdos únicos, elaborados y pintados a mano,
          inspirados en la belleza, la cultura, los paisajes y las tradiciones
          de Colombia.
        </p>
        <Link className="button button-primary" to="/tienda">
          Ver la tienda
        </Link>
      </div>
      <img
        className="hero-photo"
        src="/fotos/imanes-guitarra-medellin.jpg"
        alt="Imanes en forma de guitarra de Medellín"
      />
    </section>
  );
}
