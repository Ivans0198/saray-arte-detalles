import { useState } from "react";

interface MessagePreviewProps {
  message: string;
  /** Si ya tiene todo lo que necesita; si no, muestra qué falta. */
  onCheck: () => boolean;
}

/** El mensaje como llega, para leerlo antes o copiarlo si no hay WhatsApp. */
export function MessagePreview({ message, onCheck }: MessagePreviewProps) {
  const [result, setResult] = useState<{ message: string; text: string }>();
  const copy = async () => {
    if (!onCheck()) return;
    try {
      await navigator.clipboard.writeText(message);
      setResult({ message, text: "Mensaje copiado." });
    } catch {
      // El navegador no dio permiso: el texto se puede seleccionar a mano.
      setResult({
        message,
        text: "No se pudo copiar. Selecciona el texto y cópialo.",
      });
    }
  };
  return (
    <section className="message-preview" aria-labelledby="message-title">
      <h2 id="message-title">
        Así llega tu mensaje a Saray Arte &amp; Detalles
      </h2>
      <p className="message-text">{message}</p>
      <button
        type="button"
        className="button button-outline"
        onClick={() => void copy()}
      >
        Copiar mensaje
      </button>
      <p role="status">{result?.message === message && result.text}</p>
    </section>
  );
}
