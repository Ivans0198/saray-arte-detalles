import { useEffect, useRef, useState } from "react";
import { MAX_PHOTOS } from "./photo-rules";
import type { SavedPhoto } from "./product-photos.server";
import { resizePhoto } from "./resize-photo";

const UNREADABLE = "no se pudo leer. Si está en la nube, descárgala primero.";

/** Una foto del formulario: ya guardada (`id`) o nueva (`file`). */
export type FormPhoto = { key: string; src: string } & (
  { id: number } | { file: File }
);

export interface PhotosState {
  photos: FormPhoto[];
  hasChanges: boolean;
  /** Si se agregó, movió o quitó alguna, aunque quede como al principio. */
  isTouched: boolean;
  isPreparing: boolean;
  /** Por qué no se agregó cada archivo de la última elección. */
  problems: string[];
  add: (files: File[]) => Promise<void>;
  move: (from: number, to: number) => void;
  remove: (index: number) => void;
}

function toFormPhoto({ id, path }: SavedPhoto): FormPhoto {
  return { key: String(id), src: path, id };
}

function release(photo: FormPhoto): void {
  if ("file" in photo) URL.revokeObjectURL(photo.src);
}

/** El orden que lee el servidor: ver contracts/rutas.md. */
export function toPhotoOrder(photos: FormPhoto[]): string {
  const files = photos.filter((photo) => "file" in photo);
  return JSON.stringify(
    photos.map((photo) =>
      "file" in photo ? { file: files.indexOf(photo) } : { id: photo.id },
    ),
  );
}

/** Suelta las fotos de la memoria al salir de la pantalla. */
function useReleaseOnLeave(photos: FormPhoto[]): void {
  const latest = useRef(photos);
  useEffect(() => {
    latest.current = photos;
  }, [photos]);
  useEffect(() => () => latest.current.forEach(release), []);
}

export function usePhotos(saved: SavedPhoto[]): PhotosState {
  const [photos, setPhotos] = useState(() => saved.map(toFormPhoto));
  const [problems, setProblems] = useState<string[]>([]);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  useReleaseOnLeave(photos);

  async function add(files: File[]) {
    const room = MAX_PHOTOS - photos.length;
    const found: string[] = [];
    setProblems([]);
    setIsPreparing(true);
    // De una en una: varias fotos grandes a la vez no caben en un celular.
    for (const file of files.slice(0, room)) {
      const prepared = await resizePhoto(file).catch((error: unknown) => {
        console.warn("No se pudo leer el archivo", error);
        return { ok: false, error: `«${file.name}» ${UNREADABLE}` } as const;
      });
      if (!prepared.ok) {
        found.push(prepared.error);
        continue;
      }
      const src = URL.createObjectURL(prepared.file);
      const photo = { key: src, src, file: prepared.file };
      setIsTouched(true);
      setPhotos((before) => [...before, photo]);
    }
    if (files.length > room) {
      found.push(`Caben hasta ${MAX_PHOTOS} fotos: no se agregaron todas.`);
    }
    setProblems(found);
    setIsPreparing(false);
  }

  function move(from: number, to: number) {
    setIsTouched(true);
    setPhotos((before) => {
      const after = [...before];
      after.splice(to, 0, ...after.splice(from, 1));
      return after;
    });
  }

  function remove(index: number) {
    setIsTouched(true);
    setProblems([]);
    setPhotos((before) => {
      const removed = before[index];
      if (removed) release(removed);
      return before.filter((photo) => photo !== removed);
    });
  }

  const hasChanges =
    toPhotoOrder(photos) !== toPhotoOrder(saved.map(toFormPhoto));
  return {
    photos,
    hasChanges,
    isTouched,
    isPreparing,
    problems,
    add,
    move,
    remove,
  };
}
