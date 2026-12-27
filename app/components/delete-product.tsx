import "../styles/delete-product.css";
import { useState } from "react";
import { useFetcher } from "react-router";
import type { ProductProblem } from "../lib/product-submit";
import { Modal, ModalActions } from "./modal";

interface DeletableProduct {
  name: string;
  isVisible: boolean;
}

/** La respuesta al ocultar. Al eliminar, se vuelve a la lista. */
export interface ProductHidden {
  kind: "hidden";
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
  const { state, formData, data, submit } = useFetcher<
    ProductProblem | ProductHidden
  >();
  const [isAsking, setIsAsking] = useState(false);
  // La página no se vuelve a pedir al ocultar: aquí se recuerda.
  const [isHidden, setIsHidden] = useState(false);
  if (data?.kind === "hidden" && !isHidden) setIsHidden(true);

  const isBusy = state !== "idle";
  function findStatus(): Status {
    if (isBusy) {
      return formData?.get("intent") === "hide" ? "hiding" : "deleting";
    }
    if (data && data.kind !== "hidden") return "failed";
    return isHidden ? "hidden" : "idle";
  }
  const send = (intent: "delete" | "hide") =>
    void submit({ intent }, { method: "post" });
  return {
    product: { ...product, isVisible: product.isVisible && !isHidden },
    status: findStatus(),
    isAsking,
    ask: () => {
      if (!isBusy) setIsAsking(true);
    },
    cancel: () => setIsAsking(false),
    remove: () => send("delete"),
    hide: () => send("hide"),
  };
}

/** El botón, con lo último que pasó. */
export function DeleteProduct({ status, ask }: ProductDeletion) {
  const isBusy = status === "deleting" || status === "hiding";
  return (
    <div className="delete-product">
      {status === "failed" && (
        <p role="alert" className="field-error">
          Puede que el producto siga igual. Revisa tu conexión y prueba de
          nuevo.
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
