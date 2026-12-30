import { type FormEvent, type RefObject, useEffect, useRef } from "react";
import { Form, useNavigate } from "react-router";
import {
  MAX_SEARCH_LENGTH,
  SORT_LABELS,
  type StoreFacets,
  type StoreQuery,
  readStoreQuery,
  storePath,
} from "../lib/store-query";

const FORM_ID = "store-filters";

/** Si el campo con ese nombre y valor va marcado en esta búsqueda. */
function isChecked(query: StoreQuery, { name, value }: HTMLInputElement) {
  return name === "lugar"
    ? value === (query.place ?? "")
    : query.categoryIds.includes(Number(value));
}

/** Al volver atrás o quitar los filtros, los campos siguen a la dirección. */
function useFieldsLikeQuery(
  query: StoreQuery,
): RefObject<HTMLFormElement | null> {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    for (const field of form.current?.elements ?? []) {
      if (field instanceof HTMLSelectElement) field.value = query.sort;
      if (!(field instanceof HTMLInputElement)) continue;
      if (field.type !== "search") field.checked = isChecked(query, field);
      // Mientras se escribe no: podría pisar la última letra.
      else if (field !== document.activeElement) field.value = query.search;
    }
  }, [query]);
  return form;
}

/** En el celular abre los filtros, también sin JavaScript. */
function FiltersToggle() {
  return (
    <details className="store-filters-toggle">
      <summary className="button button-outline">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M4 7h16M7 12h10M10 17h4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        Buscar y filtrar
      </summary>
    </details>
  );
}

function SearchField({ search }: { search: string }) {
  return (
    <div className="store-search">
      <label htmlFor="store-search">Buscar</label>
      <input
        id="store-search"
        type="search"
        name="q"
        defaultValue={search}
        maxLength={MAX_SEARCH_LENGTH}
        placeholder="Taza, guitarra, Guatapé…"
      />
      <button className="button button-brown">Buscar</button>
    </div>
  );
}

interface FilterProps {
  query: StoreQuery;
  facets: StoreFacets;
}

function CategoryFilter({ query, facets }: FilterProps) {
  return (
    <fieldset>
      <legend>Categorías</legend>
      {facets.categories.map(({ id, name }) => (
        <label key={id} className="store-category">
          <input
            type="checkbox"
            name="categoria"
            value={id}
            defaultChecked={query.categoryIds.includes(id)}
          />
          {name}
        </label>
      ))}
    </fieldset>
  );
}

function PlaceFilter({ query, facets }: FilterProps) {
  return (
    <fieldset>
      <legend>Lugar</legend>
      <div className="store-places">
        {[null, ...facets.places].map((place) => (
          <label key={place} className="store-place">
            <input
              type="radio"
              name="lugar"
              value={place ?? ""}
              defaultChecked={query.place === place}
            />
            {place ?? "Todos"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Sin JavaScript, el botón envía el mismo formulario. */
export function StoreFilters({ query, facets }: FilterProps) {
  const navigate = useNavigate();
  const form = useFieldsLikeQuery(query);

  function apply(element: HTMLFormElement) {
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(element)) {
      params.append(name, String(value));
    }
    // Una dirección corta, y «atrás» no recorre los filtros uno por uno.
    void navigate(storePath(readStoreQuery(params, facets)), {
      replace: true,
      preventScrollReset: true,
    });
  }

  function applyChoice(event: FormEvent<HTMLFormElement>) {
    // El texto espera a «Buscar» o a Enter.
    if (
      event.target instanceof HTMLInputElement &&
      event.target.type === "search"
    ) {
      return;
    }
    apply(event.currentTarget);
  }

  return (
    <>
      <FiltersToggle />
      <Form
        ref={form}
        id={FORM_ID}
        action="/tienda"
        role="search"
        className="store-filters"
        onChange={applyChoice}
        onSubmit={(event) => {
          event.preventDefault();
          apply(event.currentTarget);
        }}
      >
        <SearchField search={query.search} />
        <CategoryFilter query={query} facets={facets} />
        <PlaceFilter query={query} facets={facets} />
      </Form>
    </>
  );
}

/** El orden va junto a la lista, pero es parte del mismo formulario. */
export function StoreSort({ query }: { query: StoreQuery }) {
  return (
    <div className="store-sort">
      <label htmlFor="store-sort">Ordenar por</label>
      <select
        id="store-sort"
        name="orden"
        form={FORM_ID}
        defaultValue={query.sort}
        // Está fuera del formulario: su cambio no pasa por él.
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {Object.entries(SORT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <noscript>
        <button className="button button-outline" form={FORM_ID}>
          Ordenar
        </button>
      </noscript>
    </div>
  );
}
