import { useIsSaving } from "../lib/use-is-saving";

interface SaveNoticeProps {
  /** Cómo terminó el último guardado, si hubo uno. */
  outcome: "saved" | "invalid" | "failed" | undefined;
  savedText: string;
  /** Lo escrito quedó guardado cuando la sesión venció. */
  isRecovered: boolean;
}

/** Qué pasó al guardar una pantalla del panel. */
export function SaveNotice({
  outcome,
  savedText,
  isRecovered,
}: SaveNoticeProps) {
  const isSaving = useIsSaving();
  if (isSaving) return null;
  if (outcome === "failed") {
    return (
      <p role="alert" className="form-error save-notice">
        Puede que no se haya guardado. Revisa tu conexión y vuelve a guardar.
      </p>
    );
  }
  const recovered = "Recuperamos lo que habías escrito. Revísalo y guarda.";
  const text =
    outcome === "saved" ? savedText : isRecovered && !outcome && recovered;
  return (
    text && (
      <p role="status" className="notice">
        {text}
      </p>
    )
  );
}
