export const MAX_CATEGORY_NAME_LENGTH = 40;

export type CategoryName =
  { ok: true; name: string } | { ok: false; error: string };

/** Revisa el nombre de una categoría y le quita los espacios de más. */
export function readCategoryName(text: unknown): CategoryName {
  const name = typeof text === "string" ? text.trim().replace(/\s+/g, " ") : "";
  if (name === "") return { ok: false, error: "Escribe el nombre." };
  return name.length > MAX_CATEGORY_NAME_LENGTH
    ? {
        ok: false,
        error: `Usa ${MAX_CATEGORY_NAME_LENGTH} caracteres o menos.`,
      }
    : { ok: true, name };
}
