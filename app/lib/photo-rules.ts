export const MAX_PHOTOS = 8;
export const MAX_PHOTO_BYTES = 10 * 2 ** 20;
/** Con estos primeros bytes alcanza para reconocer una foto. */
export const SIGNATURE_BYTES = 12;

export type PhotoKind = "jpeg" | "png" | "webp" | "heic";

const JPEG_START = "\xff\xd8\xff";
const PNG_START = "\x89PNG\r\n\x1a\n";
// Las marcas con que empiezan las fotos HEIC de los celulares.
const HEIC_START = /^.{4}ftyp(hei[cxms]|hev[cx]|mif1|msf1)/s;
const WEBP_START = /^RIFF.{4}WEBP/s;

/** Reconoce una foto por sus primeros bytes: el nombre puede mentir. */
export function photoKind(bytes: Uint8Array): PhotoKind | null {
  const start = String.fromCharCode(...bytes.subarray(0, SIGNATURE_BYTES));
  if (start.startsWith(JPEG_START)) return "jpeg";
  if (start.startsWith(PNG_START)) return "png";
  if (WEBP_START.test(start)) return "webp";
  return HEIC_START.test(start) ? "heic" : null;
}

export async function photoKindOf(file: Blob): Promise<PhotoKind | null> {
  const start = await file.slice(0, SIGNATURE_BYTES).arrayBuffer();
  return photoKind(new Uint8Array(start));
}
