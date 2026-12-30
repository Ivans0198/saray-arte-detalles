export const MAX_EMAIL_LENGTH = 254;

/** El contacto de la tienda. Nulo es «sin configurar». */
export interface Contact {
  /** Solo dígitos, con código de país, como lo pide wa.me. */
  whatsapp: string | null;
  /** El usuario, sin @. */
  instagram: string | null;
  email: string | null;
}

/** Lo que llega del formulario: todo es texto. */
export type ContactInput = Record<keyof Contact, string>;
export type ContactErrors = Partial<Record<keyof Contact, string>>;
export type ContactValidation =
  { ok: true; contact: Contact } | { ok: false; errors: ContactErrors };

type Field = { value: string | null } | { error: string };

const PHONE_SEPARATORS = /[\s().-]/g;
const COLOMBIA_CODE = "57";
const COLOMBIAN_MOBILE = /^3\d{9}$/;
const COLOMBIAN_WITH_CODE = /^57\d{10}$/;
const INTERNATIONAL = /^[1-9]\d{7,14}$/;
const INSTAGRAM_LINK = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i;
const LINK_ENDING = /\/?(?:[?#].*)?$/;
// Direcciones de publicaciones, no de un perfil.
const INSTAGRAM_PATHS = ["p", "reel", "reels", "stories", "explore"];
const INSTAGRAM_USER = /^[a-z0-9._]{1,30}$/i;
// Sin comas, «?», «&» ni «#»: el correo va dentro de un enlace mailto.
const EMAIL = /^[^\s@,;?&#<>"]+@[^\s@,;?&#<>"]+\.[^\s@,;?&#<>"]+$/;

/** El número con su código de país, o null si no se entiende. */
export function readPhone(text: string): string | null {
  const compact = text.replace(PHONE_SEPARATORS, "");
  if (COLOMBIAN_MOBILE.test(compact)) return COLOMBIA_CODE + compact;
  const digits = compact.replace(/^\+/, "");
  if (digits.startsWith(COLOMBIA_CODE)) {
    return COLOMBIAN_WITH_CODE.test(digits) ? digits : null;
  }
  // Sin el + no se sabe si los primeros dígitos son el código del país.
  return compact.startsWith("+") && INTERNATIONAL.test(digits) ? digits : null;
}

function whatsappField(text: string): Field {
  const value = readPhone(text);
  return value === null
    ? {
        error:
          "Escribe un celular como 300 123 4567, o un número con + y su código de país.",
      }
    : { value };
}

function instagramField(text: string): Field {
  const value = text
    .replace(INSTAGRAM_LINK, "")
    .replace(/^@/, "")
    .replace(LINK_ENDING, "");
  return INSTAGRAM_USER.test(value) && !INSTAGRAM_PATHS.includes(value)
    ? { value }
    : { error: "Escribe tu usuario de Instagram, por ejemplo @mitienda." };
}

export function isEmail(text: string): boolean {
  return EMAIL.test(text) && text.length <= MAX_EMAIL_LENGTH;
}

function emailField(text: string): Field {
  return isEmail(text)
    ? { value: text }
    : { error: "Escribe un correo como nombre@ejemplo.com." };
}

function optional(text: string, read: (text: string) => Field): Field {
  const trimmed = text.trim();
  return trimmed === "" ? { value: null } : read(trimmed);
}

/** Revisa los tres datos y devuelve el contacto limpio, o cada error. */
export function validateContact(input: ContactInput): ContactValidation {
  const whatsapp = optional(input.whatsapp, whatsappField);
  const instagram = optional(input.instagram, instagramField);
  const email = optional(input.email, emailField);
  if ("value" in whatsapp && "value" in instagram && "value" in email) {
    return {
      ok: true,
      contact: {
        whatsapp: whatsapp.value,
        instagram: instagram.value,
        email: email.value,
      },
    };
  }
  const errors: ContactErrors = Object.fromEntries(
    Object.entries({ whatsapp, instagram, email }).flatMap(([name, field]) =>
      "error" in field ? [[name, field.error]] : [],
    ),
  );
  return { ok: false, errors };
}

/** El número como se lee en Colombia: +57 300 123 4567. */
export function formatWhatsapp(digits: string): string {
  return `+${digits.replace(/^(57)(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3 $4")}`;
}

/** El contacto guardado, como se escribe en el formulario. */
export function contactInput(contact: Contact): ContactInput {
  const { whatsapp, instagram, email } = contact;
  return {
    whatsapp: whatsapp === null ? "" : formatWhatsapp(whatsapp),
    instagram: instagram === null ? "" : `@${instagram}`,
    email: email ?? "",
  };
}

export function readContactInput(form: FormData): ContactInput {
  const text = (name: keyof Contact) => String(form.get(name) ?? "");
  return {
    whatsapp: text("whatsapp"),
    instagram: text("instagram"),
    email: text("email"),
  };
}
