import "../styles/delete-product.css";
import { useState } from "react";
import { useFetcher } from "react-router";
import type { ProductProblem } from "../lib/product-submit";
import { Modal, ModalActions } from "./modal";
import type { VisibilityResult } from "./visibility-toggle";

const LIST_ACTION = "/admin?index";

interface DeletableProduct {
  id: number;
  name: string;
  isVisible: boolean;
}

type Status = "idle" | "deleting" | "hiding" | "hidden" | "failed";

const STATUS_TEXT = {
  hiding: "Ocultando…",
  hidden: "Ya no se ve en la tienda.",
} as const;

export interface ProductDeletion {
  product: DeletableProduct;
  status: Status;
  isAsking: boolean;
  ask: () => void;
  cancel: () => void;
  hide: () => void;
  remove: () => void;
}

/**
 * Eliminar u ocultar el producto que se edita, sin tocar lo que haya escrito
 * en el formulario.
 */
export function useProductDeletion(product: DeletableProduct): ProductDeletion {
  const deletion = useFetcher<ProductProblem>();
  const hiding = useFetcher<VisibilityResult>();
  const [isAsking, setIsAsking] = useState(false);
  // De los dos envíos, el que se hizo de último es el que se cuenta.
  const [last, setLast] = useState<"delete" | "hide" | null>(null);

  function findStatus(): Status {
    if (deletion.state !== "idle") return "deleting";
    if (hiding.state !== "idle") return "hiding";
    if (last === "delete" && deletion.data) return "failed";
    if (last !== "hide" || !hiding.data) return "idle";
    if (hiding.data.outcome !== "saved") return "failed";
    // Pudo volver a mostrarse en otro dispositivo.
    return product.isVisible ? "idle" : "hidden";
  }
  const status = findStatus();
  const isBusy = status === "deleting" || status === "hiding";
  return {
    product,
    status,
    isAsking,
    ask: () => {
      if (!isBusy) setIsAsking(true);
    },
    cancel: () => setIsAsking(false),
    remove: () => {
      setLast("delete");
      void deletion.submit({ intent: "delete" }, { method: "post" });
    },
    hide: () => {
      setLast("hide");
      void hiding.submit(
        { id: product.id, visible: "0" },
        { method: "post", action: LIST_ACTION },
      );
    },
  };
}

/** El botón, con lo último que pasó. */
export function DeleteProduct({ status, ask }: ProductDeletion) {
  const isBusy = status === "deleting" || status === "hiding";
  return (
    <div className="delete-product">
      {status === "failed" && (
        <p role="alert" className="field-error">
          Puede que no haya cambiado. Revisa tu conexión y prueba de nuevo.
        </p>
      )}
      <p role="status">
        {(status === "hiding" || status === "hidden") && STATUS_TEXT[status]}
      </p>
      <button
        type="button"
        className="button delete-button"
        aria-disabled={isBusy}
        onClick={ask}
      >
        {status === "deleting" ? "Eliminando…" : "Eliminar producto"}
      </button>
    </div>
  );
}

export function DeleteQuestion({
  product: { name, isVisible },
  cancel,
  hide,
  remove,
}: ProductDeletion) {
  return (
    <Modal title={`¿Eliminar «${name}»?`} onClose={cancel}>
      <p>Se borra para siempre: no se puede deshacer.</p>
      <p>
        {isVisible
          ? "Si solo quieres dejar de venderlo por ahora, ocúltalo: sale de la tienda y lo conservas aquí."
          : "Ya está oculto: los clientes no lo ven en la tienda."}
      </p>
      <ModalActions>
        <button className="button button-outline">Cancelar</button>
        {isVisible && (
          <button className="button button-outline" onClick={hide}>
            Ocultar
          </button>
        )}
        <button className="button button-primary" onClick={remove}>
          Eliminar
        </button>
      </ModalActions>
    </Modal>
  );
}
