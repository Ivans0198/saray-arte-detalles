type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type Draft = Record<string, string>;

const draftKey = (path: string) => `saray:borrador:${path}`;

function isDraft(value: unknown): value is Draft {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((field) => typeof field === "string")
  );
}

function parseDraft(text: string): Draft | null {
  try {
    const value: unknown = JSON.parse(text);
    return isDraft(value) ? value : null;
  } catch {
    // Un borrador dañado vale lo mismo que ninguno.
    return null;
  }
}

/** Guarda lo escrito en una pantalla, por si la sesión venció al enviarlo. */
export function saveDraft(
  storage: DraftStorage,
  path: string,
  fields: Draft,
): void {
  try {
    storage.setItem(draftKey(path), JSON.stringify(fields));
  } catch (error) {
    // Sin espacio o en modo privado: se guarda el producto, sin respaldo.
    console.warn("No se pudo guardar el borrador", error);
  }
}

export function clearDraft(storage: DraftStorage, path: string): void {
  storage.removeItem(draftKey(path));
}

/** Devuelve el borrador de esa pantalla una sola vez. */
export function takeDraft(storage: DraftStorage, path: string): Draft | null {
  const text = storage.getItem(draftKey(path));
  clearDraft(storage, path);
  return text === null ? null : parseDraft(text);
}
