import { useIsSaving } from "../lib/use-is-saving";

interface SaveNoticeProps {
  /** Cómo terminó el último guardado, si hubo uno. */
  outcome: "saved" | "invalid" | "failed" | undefined;
  savedText: string;
}

/** En un formulario largo, el aviso puede salir fuera de la pantalla. */
function bringIntoView(notice: HTMLElement | null): void {
  notice?.scrollIntoView({ block: "nearest" });
}

/** Qué pasó al guardar una pantalla del panel. */
export function SaveNotice({ outcome, savedText }: SaveNoticeProps) {
  const isSaving = useIsSaving();
  if (isSaving) return null;
  if (outcome === "failed") {
    return (
      <p ref={bringIntoView} role="alert" className="form-error save-notice">
        Puede que no se haya guardado. Revisa tu conexión y vuelve a guardar.
      </p>
    );
  }
  if (outcome !== "saved") return null;
  return (
    <p ref={bringIntoView} role="status" className="notice">
      {savedText}
    </p>
  );
}

/** Lo escrito quedó guardado en el navegador cuando la sesión venció. */
export function RecoveredNotice({ isRecovered }: { isRecovered: boolean }) {
  const isSaving = useIsSaving();
  if (!isRecovered || isSaving) return null;
  return (
    <p role="status" className="notice">
      Recuperamos lo que habías escrito. Revísalo y guarda.
    </p>
  );
}
