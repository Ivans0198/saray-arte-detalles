const DIACRITICS = /\p{Diacritic}/gu;
const FALLBACK_SLUG = "producto";

/** El texto sin tildes, mayúsculas ni espacios de más, para comparar. */
export function textKey(text: string): string {
  return text
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function slugify(name: string): string {
  const slug = textKey(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || FALLBACK_SLUG;
}

/** La dirección de un producto: su nombre, con -2, -3… si ya está tomada. */
export function uniqueSlug(name: string, taken: readonly string[]): string {
  const base = slugify(name);
  const used = new Set(taken);
  let slug = base;
  for (let copy = 2; used.has(slug); copy += 1) slug = `${base}-${copy}`;
  return slug;
}
