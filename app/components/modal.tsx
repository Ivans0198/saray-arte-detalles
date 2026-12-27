import "../styles/modal.css";
import { type ReactNode, useEffect, useId, useRef } from "react";

interface ModalProps {
  title: string;
  /** Se llama al cerrarla con Escape o con un botón de `ModalActions`. */
  onClose: () => void;
  children: ReactNode;
}

/** Una ventana sobre la página. El navegador encierra el foco y lo devuelve. */
export function Modal({ title, onClose, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}

/** Los botones de la ventana: uno sin `onClick` solo la cierra. */
export function ModalActions({ children }: { children: ReactNode }) {
  return (
    <form method="dialog" className="modal-actions">
      {children}
    </form>
  );
}
