import "../styles/product-list.css";
import { useEffect, useRef } from "react";
import { Form, useSubmit } from "react-router";
import type { Category } from "../lib/categories.server";
import type { ProductCounts, ProductFilter } from "../lib/product-list.server";

export function ProductCounters({ counts }: { counts: ProductCounts }) {
  const counters = [
    { label: "Publicados", count: counts.published },
    { label: "Agotados", count: counts.soldOut },
    { label: "Ocultos", count: counts.hidden },
  ];
  return (
    <dl className="product-counters">
      {counters.map(({ label, count }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{count}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Busca mientras se escribe. La búsqueda queda en la dirección. */
export function ProductFilters({
  filter: { search, categoryId },
  categories,
}: {
  filter: ProductFilter;
  categories: Category[];
}) {
  const submit = useSubmit();
  const form = useRef<HTMLFormElement>(null);
  const category = categoryId === null ? "" : String(categoryId);
  useEffect(() => {
    // Al quitar los filtros o volver atrás, los campos siguen a la dirección.
    // Mientras se escribe no: llegaría una búsqueda anterior.
    if (!form.current || form.current.contains(document.activeElement)) return;
    for (const [name, value] of Object.entries({
      q: search,
      categoria: category,
    })) {
      const field = form.current.elements.namedItem(name);
      if (field instanceof HTMLInputElement) field.value = value;
      if (field instanceof HTMLSelectElement) field.value = value;
    }
  }, [search, category]);
  return (
    <Form
      ref={form}
      action="/admin"
      role="search"
      className="product-filters"
      onChange={(event) => {
        // Cada letra reemplaza la anterior: «atrás» no las recorre una por una.
        void submit(event.currentTarget, { replace: true });
      }}
    >
      <label>
        Buscar producto
        <input
          type="search"
          name="q"
          defaultValue={search}
          placeholder="Nombre del producto"
          autoComplete="off"
        />
      </label>
      <label>
        Categoría
        <select name="categoria" defaultValue={category}>
          <option value="">Todas</option>
          {categories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </Form>
  );
}
