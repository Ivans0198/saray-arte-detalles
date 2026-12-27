import { useId } from "react";
import { useActionData, useFetcher, useLocation } from "react-router";
import type { Product } from "../lib/products.server";

type Outcome = "saved" | "without-photo" | "failed";

export interface VisibilityResult {
  id: number;
  outcome: Outcome;
}

const PROBLEMS: Record<Exclude<Outcome, "saved">, string> = {
  "without-photo": "No se puede mostrar: necesita al menos una foto.",
  failed: "Puede que no haya cambiado. Revisa tu conexión y prueba de nuevo.",
};

function visibilityText(isVisible: boolean, photo: string | null): string {
  if (!isVisible) return "Oculto";
  return photo === null ? "Sin foto: no sale en la tienda" : "Visible";
}

function savingText(isVisible: boolean): string {
  return isVisible ? "Mostrando…" : "Ocultando…";
}

/** A la misma lista, con sus filtros: sin JavaScript la página se recarga. */
function useListAction(): string {
  const query = new URLSearchParams(useLocation().search);
  query.set("index", "");
  return `/admin?${query}`;
}

/** La casilla de cada fila. Es un botón: funciona antes de cargar el JavaScript. */
export function VisibilityToggle({ product }: { product: Product }) {
  const fetcher = useFetcher<VisibilityResult>();
  // Sin JavaScript, la respuesta llega con la página y dice de qué fila es.
  const pageAnswer = useActionData<VisibilityResult>();
  const action = useListAction();
  const problemId = useId();
  const isSaving = fetcher.state !== "idle";
  // Mientras se guarda, se ve como va a quedar.
  const sent = fetcher.formData?.get("visible");
  const isVisible = sent ? sent === "1" : product.visible;
  const answer = [fetcher.data, pageAnswer].find(
    (result) => result?.id === product.id,
  );
  const problem =
    answer && answer.outcome !== "saved" && !isSaving
      ? PROBLEMS[answer.outcome]
      : null;
  return (
    <div className="visibility">
      <fetcher.Form
        method="post"
        action={action}
        onSubmit={(event) => {
          if (isSaving) event.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={product.id} />
        <button
          role="checkbox"
          aria-checked={isVisible}
          aria-disabled={isSaving}
          aria-label={`Mostrar en la tienda: ${product.name}`}
          aria-describedby={problem ? problemId : undefined}
          name="visible"
          value={isVisible ? "0" : "1"}
        >
          <span aria-hidden="true" className="visibility-box" />
          {isSaving
            ? savingText(isVisible)
            : visibilityText(isVisible, product.photo)}
        </button>
      </fetcher.Form>
      {problem && (
        <p id={problemId} role="alert" className="field-error">
          {problem}
        </p>
      )}
    </div>
  );
}
