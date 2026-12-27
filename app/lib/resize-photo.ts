import { MAX_PHOTO_BYTES, photoKindOf } from "./photo-rules";

const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.85;

export type PreparedPhoto =
  { ok: true; file: File } | { ok: false; error: string };

/** Abre la foto ya girada como se tomó. Null si el navegador no puede. */
async function openPhoto(file: File): Promise<HTMLImageElement | null> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch (error) {
    console.warn("No se pudo abrir la foto", error);
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawAsJpeg(image: HTMLImageElement): Promise<Blob | null> {
  const { naturalWidth: width, naturalHeight: height } = image;
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) return Promise.resolve(null);
  // JPEG no tiene transparencia: sin fondo, saldría negra.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
  });
}

/** Reduce una foto a 1600 px y la pasa a JPEG, o dice por qué no se puede. */
export async function resizePhoto(file: File): Promise<PreparedPhoto> {
  const refuse = (reason: string): PreparedPhoto => ({
    ok: false,
    error: `«${file.name}» ${reason}`,
  });
  if (file.size > MAX_PHOTO_BYTES) return refuse("pesa más de 10 MB.");
  const kind = await photoKindOf(file);
  if (kind === null) return refuse("no es una foto JPG, PNG o WebP.");
  const image = await openPhoto(file);
  if (!image) {
    return refuse(
      kind === "heic"
        ? "es HEIC y este dispositivo no puede abrirla. Súbela desde el iPhone donde la tomaste, o guárdala en JPG. Para que las próximas salgan en JPG, en el iPhone elige Ajustes, Cámara, Formatos y Más compatible."
        : "no se puede abrir: puede estar dañada.",
    );
  }
  const jpeg = await drawAsJpeg(image);
  return jpeg
    ? { ok: true, file: new File([jpeg], `${crypto.randomUUID()}.jpg`) }
    : refuse("no se pudo preparar. Prueba con otra foto.");
}
