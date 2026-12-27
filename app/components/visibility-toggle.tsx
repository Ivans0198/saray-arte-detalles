import { useId } from "react";
import { useFetcher } from "react-router";
import type { Product } from "../lib/products.server";

export type VisibilityResult = "saved" | "without-photo" | "failed";

const PROBLEMS: Record<Exclude<VisibilityResult, "saved">, string> = {
  "without-photo": "No se puede mostrar: necesita al menos una foto.",
  failed: "Puede que no haya cambiado. Revisa tu conexión y prueba de nuevo.",
};

function visibilityText(isVisible: boolean, photo: string | null): string {
  if (!isVisible) return "Oculto";
  return photo === null ? "Sin foto: no sale en la tienda" : "Visible";
}

/** La casilla de cada fila. Es un botón: funciona antes de cargar el JavaScript. */
export function VisibilityToggle({ product }: { product: Product }) {
  const fetcher = useFetcher<VisibilityResult>();
  const problemId = useId();
  const isSaving = fetcher.state !== "idle";
  // Mientras se guarda, se ve como va a quedar.
  const sent = fetcher.formData?.get("visible");
  const isVisible = sent ? sent === "1" : product.visible;
  const result = isSaving ? undefined : fetcher.data;
  const problem = result && result !== "saved" ? PROBLEMS[result] : null;
  return (
    <div className="visibility">
      <fetcher.Form
        method="post"
        action="/admin?index"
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
          {visibilityText(isVisible, product.photo)}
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
