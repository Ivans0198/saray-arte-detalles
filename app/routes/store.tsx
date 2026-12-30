import "../styles/store.css";
import { useId } from "react";
import { Link, useNavigation } from "react-router";
import type { Route } from "./+types/store";
import { Pagination } from "../components/pagination";
import { ProductCard } from "../components/product-card";
import { StoreFilters, StoreSort } from "../components/store-filters";
import { listCategories } from "../lib/categories.server";
import { getContact } from "../lib/contact.server";
import { whatsappUrl } from "../lib/order-message";
import { listStoreProducts } from "../lib/products.server";
import {
  type StorePage,
  browseProducts,
  isFiltered,
  readStoreQuery,
  storeFacets,
  storePath,
} from "../lib/store-query";

const CUSTOM_REQUEST =
  "¡Hola, Saray Arte & Detalles! No encontré en la tienda lo que busco. ¿Me ayudan con un detalle por encargo?";

export function meta() {
  return [{ title: "Tienda · Saray Arte & Detalles" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = context.env.DB;
  const [products, categories, { whatsapp }] = await Promise.all([
    listStoreProducts(db),
    listCategories(db),
    getContact(db),
  ]);
  const facets = storeFacets(products, categories);
  const query = readStoreQuery(new URL(request.url).searchParams, facets);
  return {
    hasProducts: products.length > 0,
    facets,
    query,
    results: browseProducts(products, query),
    whatsapp,
  };
}

function describeResults({ total, first, last, pageCount }: StorePage) {
  if (total === 0) return "Ningún producto";
  const products = total === 1 ? "1 producto" : `${total} productos`;
  return pageCount === 1
    ? `Mostrando ${products}`
    : `Mostrando ${first} a ${last} de ${products}`;
}

interface CustomRequestProps {
  whatsapp: string;
  /** Con los filtros, o después de la lista en el celular. */
  position: "beside" | "after";
}

/** Se pinta en los dos sitios y el CSS deja uno: así el teclado sigue lo que se ve. */
function CustomRequest({ whatsapp, position }: CustomRequestProps) {
  const titleId = useId();
  return (
    <aside
      className={`custom-request custom-request-${position}`}
      aria-labelledby={titleId}
    >
      <h2 id={titleId}>¿No encuentras lo que buscas?</h2>
      <p>En Saray Arte &amp; Detalles hacemos detalles por encargo.</p>
      <a
        className="button button-whatsapp"
        href={whatsappUrl(whatsapp, CUSTOM_REQUEST)}
      >
        Preguntar por WhatsApp
      </a>
    </aside>
  );
}

type StoreData = Route.ComponentProps["loaderData"];

function Results({ query, results }: Pick<StoreData, "query" | "results">) {
  const { products, total, page, pageCount } = results;
  // Abrir un producto también carga, pero la lista no va a cambiar.
  const isUpdating = useNavigation().location?.pathname === "/tienda";
  return (
    <div className="store-results" aria-busy={isUpdating}>
      <div className="store-status">
        <p role="status">{describeResults(results)}</p>
        {isFiltered(query) && total > 0 && (
          <Link to="/tienda" preventScrollReset>
            Quitar los filtros
          </Link>
        )}
        <StoreSort query={query} />
      </div>
      {total === 0 ? (
        <div className="empty store-no-results">
          <p>No encontramos productos con esa búsqueda.</p>
          <Link
            to="/tienda"
            className="button button-outline"
            preventScrollReset
          >
            Ver todos los productos
          </Link>
        </div>
      ) : (
        <ul className="product-grid">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} to={`/tienda/${product.slug}`} />
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        pathTo={(number) => storePath({ ...query, page: number })}
      />
    </div>
  );
}

export default function Store({ loaderData }: Route.ComponentProps) {
  const { hasProducts, facets, query, results, whatsapp } = loaderData;
  return (
    <section className="container store">
      <nav aria-label="Dónde estás" className="breadcrumb">
        <Link to="/">Inicio</Link> / <span>Tienda</span>
      </nav>
      <h1>La tienda</h1>
      <p className="lead">
        Detalles únicos, artesanías y recuerdos con el encanto de Antioquia.
        ¡Llévate un pedacito de nuestra tierra!
      </p>
      {hasProducts ? (
        <div className="store-browse">
          <StoreFilters query={query} facets={facets} />
          {whatsapp !== null && (
            <CustomRequest whatsapp={whatsapp} position="beside" />
          )}
          <Results query={query} results={results} />
          {whatsapp !== null && (
            <CustomRequest whatsapp={whatsapp} position="after" />
          )}
        </div>
      ) : (
        <p className="empty">
          Pronto habrá productos nuevos. Vuelve en unos días.
        </p>
      )}
    </section>
  );
}
