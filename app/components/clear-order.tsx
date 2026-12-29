import { useRef, useState } from "react";
import { updateOrder } from "../lib/use-order";
import { Modal, ModalActions } from "./modal";

/** Vacía el pedido, después de preguntar. */
export function ClearOrder({ onEmptied }: { onEmptied: () => void }) {
  const [isAsking, setIsAsking] = useState(false);
  const isConfirmed = useRef(false);
  const close = () => {
    setIsAsking(false);
    // Con la ventana ya cerrada: antes, el foco no puede salir de ella.
    if (!isConfirmed.current) return;
    updateOrder(() => []);
    onEmptied();
  };
  return (
    <>
      <button
        type="button"
        className="order-empty"
        onClick={() => setIsAsking(true)}
      >
        Vaciar mi pedido
      </button>
      {isAsking && (
        <Modal title="¿Vaciar tu pedido?" onClose={close}>
          <p>Se quitan todos los productos.</p>
          <ModalActions>
            <button className="button button-outline">Cancelar</button>
            <button
              className="button button-primary"
              onClick={() => {
                isConfirmed.current = true;
              }}
            >
              Vaciar
            </button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}
