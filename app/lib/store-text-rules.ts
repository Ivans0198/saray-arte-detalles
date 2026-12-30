/** Los textos que cambia la administradora. */
export interface StoreTexts {
  welcomeTitle: string;
  welcomeTagline: string;
  welcomeBody: string;
  aboutTitle: string;
  aboutBody: string;
  aboutClosing: string;
  /** Envíos y cambios. Vacío es «sin escribir». */
  shippingBody: string;
}

export type StoreTextErrors = Partial<Record<keyof StoreTexts, string>>;
export type StoreTextValidation =
  { ok: true; texts: StoreTexts } | { ok: false; errors: StoreTextErrors };

/** Cuántos caracteres admite cada texto. */
export const STORE_TEXT_LIMITS: Record<keyof StoreTexts, number> = {
  welcomeTitle: 80,
  welcomeTagline: 80,
  welcomeBody: 600,
  aboutTitle: 120,
  aboutBody: 2000,
  aboutClosing: 200,
  shippingBody: 3000,
};

function mapTexts(read: (name: keyof StoreTexts) => string): StoreTexts {
  return {
    welcomeTitle: read("welcomeTitle"),
    welcomeTagline: read("welcomeTagline"),
    welcomeBody: read("welcomeBody"),
    aboutTitle: read("aboutTitle"),
    aboutBody: read("aboutBody"),
    aboutClosing: read("aboutClosing"),
    shippingBody: read("shippingBody"),
  };
}

function textError(name: keyof StoreTexts, text: string): string | null {
  if (text === "" && name !== "shippingBody") return "Escribe este texto.";
  const limit = STORE_TEXT_LIMITS[name];
  return text.length > limit ? `Usa ${limit} caracteres o menos.` : null;
}

/** Revisa los textos y los devuelve limpios, o el error de cada uno. */
export function validateStoreTexts(input: StoreTexts): StoreTextValidation {
  // El formulario envía cada salto de línea como dos caracteres.
  const texts = mapTexts((name) => input[name].replaceAll("\r\n", "\n").trim());
  const names = Object.keys(STORE_TEXT_LIMITS) as (keyof StoreTexts)[];
  const errors: StoreTextErrors = Object.fromEntries(
    names.flatMap((name) => {
      const error = textError(name, texts[name]);
      return error === null ? [] : [[name, error]];
    }),
  );
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, texts };
}

export function readStoreTexts(form: FormData): StoreTexts {
  return mapTexts((name) => String(form.get(name) ?? ""));
}
