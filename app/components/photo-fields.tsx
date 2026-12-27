import "../styles/photo-fields.css";
import { useEffect, useId, useRef, useState } from "react";
import { MAX_PHOTOS } from "../lib/photo-rules";
import {
  type FormPhoto,
  type PhotosState,
  toPhotoOrder,
} from "../lib/use-photos";

/** Lo que se envía. Si no se tocaron no va nada, y quedan como están. */
function PhotoInputs({ photos }: { photos: FormPhoto[] }) {
  const files = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!files.current) return;
    const transfer = new DataTransfer();
    for (const photo of photos) {
      if ("file" in photo) transfer.items.add(photo.file);
    }
    files.current.files = transfer.files;
  }, [photos]);
  return (
    <>
      <input type="hidden" name="photoOrder" value={toPhotoOrder(photos)} />
      <input ref={files} type="file" name="photoFile" multiple hidden />
    </>
  );
}

function Photo({
  photo,
  index,
  count,
  onMove,
  onRemove,
}: {
  photo: FormPhoto;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const number = index + 1;
  return (
    <li data-photo={photo.key}>
      <div className="photo-frame">
        <img src={photo.src} alt={`Foto ${number}`} />
        {index === 0 && <span className="photo-main">Principal</span>}
      </div>
      <div className="photo-actions">
        <button
          type="button"
          data-move="before"
          disabled={index === 0}
          aria-label={`Mover antes la foto ${number}`}
          onClick={() => onMove(index - 1)}
        >
          ←
        </button>
        <button
          type="button"
          data-move="after"
          disabled={number === count}
          aria-label={`Mover después la foto ${number}`}
          onClick={() => onMove(index + 1)}
        >
          →
        </button>
        <button
          type="button"
          aria-label={`Quitar la foto ${number}`}
          onClick={onRemove}
        >
          ✕
        </button>
      </div>
    </li>
  );
}

function PhotoPicker({
  isPreparing,
  describedBy,
  isInvalid,
  onPick,
}: {
  isPreparing: boolean;
  describedBy: string;
  isInvalid: boolean;
  onPick: (files: File[]) => void;
}) {
  return (
    <label className="photo-picker">
      <span aria-hidden="true">+&nbsp;</span>Subir foto
      <input
        type="file"
        multiple
        accept="image/*"
        disabled={isPreparing}
        aria-invalid={isInvalid || undefined}
        aria-describedby={describedBy}
        onChange={({ currentTarget }) => {
          onPick([...(currentTarget.files ?? [])]);
          // Vacío, elegir otra vez el mismo archivo también avisa.
          currentTarget.value = "";
        }}
      />
    </label>
  );
}

function hintFor(count: number): string {
  if (count === 0) return "La primera será la principal. Caben hasta 8.";
  if (count === MAX_PHOTOS)
    return "Ya son 8, el máximo. Quita una para subir otra.";
  return count === 1
    ? "Es la foto principal. Caben hasta 8."
    : "La primera es la principal. Cambia el orden con las flechas.";
}

/**
 * Lleva el foco a donde sigue el trabajo después de mover o quitar una foto, y
 * dice qué pasó: el botón que lo tenía cambia de lugar o desaparece.
 */
function useFocusAfterChange(photos: FormPhoto[]) {
  const card = useRef<HTMLElement>(null);
  const [change, setChange] = useState<{
    selector: string;
    message: string;
  } | null>(null);
  useEffect(() => {
    if (change)
      card.current?.querySelector<HTMLElement>(change.selector)?.focus();
  }, [change]);
  return {
    card,
    message: change?.message ?? "",
    afterMove: (from: number, to: number) => {
      const isEnd = to === 0 || to === photos.length - 1;
      const isBefore = to < from !== isEnd;
      setChange({
        selector: `li:nth-child(${to + 1}) [data-move=${isBefore ? "before" : "after"}]`,
        message: `Ahora es la foto ${to + 1} de ${photos.length}`,
      });
    },
    // Al agregar no se mueve el foco, y lo anterior ya no se repite.
    afterAdd: () => setChange(null),
    afterRemove: () => {
      setChange({
        selector: ".photo-picker input",
        message: `Foto quitada. Quedan ${photos.length - 1}`,
      });
    },
  };
}

function Problems({ problems }: { problems: string[] }) {
  if (problems.length === 0) return null;
  return (
    <div role="alert" className="field-error photo-problems">
      <ul>
        {problems.map((problem, index) => (
          <li key={index}>{problem}</li>
        ))}
      </ul>
    </div>
  );
}

export function PhotoFields({
  state,
  error,
}: {
  state: PhotosState;
  error: string | undefined;
}) {
  const { photos, isTouched, isPreparing, problems } = state;
  const { card, message, afterMove, afterAdd, afterRemove } =
    useFocusAfterChange(photos);
  const titleId = useId();
  const noteId = useId();
  return (
    <section ref={card} className="form-card photo-fields">
      <h2 id={titleId}>Fotos</h2>
      <p id={noteId} className={error ? "field-error" : "field-hint"}>
        {error ?? hintFor(photos.length)}
      </p>
      <div className="photo-grid">
        <ul aria-labelledby={titleId}>
          {photos.map((photo, index) => (
            <Photo
              key={photo.key}
              photo={photo}
              index={index}
              count={photos.length}
              onMove={(to) => {
                state.move(index, to);
                afterMove(index, to);
              }}
              onRemove={() => {
                state.remove(index);
                afterRemove();
              }}
            />
          ))}
        </ul>
        {photos.length < MAX_PHOTOS && (
          <PhotoPicker
            isPreparing={isPreparing}
            describedBy={noteId}
            isInvalid={error !== undefined}
            onPick={(files) => {
              afterAdd();
              void state.add(files);
            }}
          />
        )}
      </div>
      <p
        aria-live="polite"
        className={isPreparing ? "photo-preparing" : "visually-hidden"}
      >
        {isPreparing ? "Preparando las fotos…" : message}
      </p>
      <Problems problems={problems} />
      {isTouched && <PhotoInputs photos={photos} />}
    </section>
  );
}
