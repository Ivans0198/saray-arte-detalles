import "../styles/product.css";
import { Link, data, isRouteErrorResponse } from "react-router";
import type { Route } from "./+types/product";
import { AddToOrder } from "../components/add-to-order";
import { Price } from "../components/price";
import { ProductCard } from "../components/product-card";
import { ProductGallery } from "../components/product-gallery";
import { getContact } from "../lib/contact.server";
import {
  type ProductDetail,
  findStoreProduct,
  listSuggestions,
} from "../lib/product-detail.server";
import { AVAILABILITY_LABELS, PLACE_ADDRESSES } from "../lib/product-rules";
import type { StoreProduct } from "../lib/products.server";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Producto · Saray Arte & Detalles" }];
  const { name, description } = loaderData.product;
  return [
    { title: `${name} · Saray Arte & Detalles` },
    ...(description ? [{ name: "description", content: description }] : []),
  ];
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const product = await findStoreProduct(context.env.DB, params.slug);
  if (product === null) throw data(null, { status: 404 });
  const [suggestions, { whatsapp }] = await Promise.all([
    listSuggestions(context.env.DB, product),
    getContact(context.env.DB),
  ]);
  return { product, suggestions, isOpen: whatsapp !== null };
}

function Details({ product }: { product: ProductDetail }) {
  const { material, size, place, availability } = product;
  return (
    <dl className="product-details">
      {material && (
        <div>
          <dt>Material</dt>
          <dd>{material}</dd>
        </div>
      )}
      {size && (
        <div>
          <dt>Medidas</dt>
          <dd>{size}</dd>
        </div>
      )}
      <div>
        <dt>Lugar</dt>
        <dd>{PLACE_ADDRESSES[place]}</dd>
      </div>
      <div>
        <dt>Disponibilidad</dt>
        <dd className={`product-details-${availability}`}>
          {AVAILABILITY_LABELS[availability]}
        </dd>
      </div>
    </dl>
  );
}

function Suggestions({ products }: { products: StoreProduct[] }) {
  if (products.length === 0) return null;
  return (
    <section className="suggestions" aria-labelledby="suggestions-title">
      <div className="container">
        <h2 id="suggestions-title">También te puede gustar</h2>
        <ul className="product-grid">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                to={`/tienda/${product.slug}`}
                heading="h3"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Product({ loaderData }: Route.ComponentProps) {
  const { product, suggestions, isOpen } = loaderData;
  const { id, name, category, badge, description } = product;
  return (
    <>
      <div className="container product">
        <nav aria-label="Dónde estás" className="breadcrumb">
          <Link to="/">Inicio</Link> / <Link to="/tienda">Tienda</Link> /{" "}
          <span>{category}</span>
        </nav>
        {/* Al pasar a otro producto, vuelve a su primera foto. */}
        <ProductGallery key={id} name={name} photos={product.photos} />
        <div className="product-info">
          {badge && <p className="product-badge">{badge}</p>}
          <h1>{name}</h1>
          <Price price={product.price} discountPrice={product.discountPrice} />
          {description && <p className="product-text">{description}</p>}
          <Details product={product} />
          <AddToOrder key={id} product={product} isOpen={isOpen} />
        </div>
      </div>
      <Suggestions products={suggestions} />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // Lo demás lo explica la pantalla de error de toda la tienda.
  if (!isRouteErrorResponse(error) || error.status !== 404) throw error;
  return (
    <div className="container message">
      <h1>Este producto ya no está</h1>
      <p>Puede que se haya vendido o que ya no lo tengamos en la tienda.</p>
      <Link to="/tienda" className="button button-primary">
        Ver la tienda
      </Link>
    </div>
  );
}
