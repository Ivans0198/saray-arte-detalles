import { useState } from "react";

interface ProductGalleryProps {
  name: string;
  photos: string[];
}

/** La foto en grande y, si hay más de una, las miniaturas para cambiarla. */
export function ProductGallery({ name, photos }: ProductGalleryProps) {
  const [shown, setShown] = useState(0);
  const count = photos.length;
  return (
    <div className="gallery">
      <img
        src={photos[shown]}
        alt={count > 1 ? `${name}, foto ${shown + 1} de ${count}` : name}
        className="gallery-photo"
      />
      {count > 1 && (
        <ul className="gallery-thumbnails" aria-label="Más fotos">
          {photos.map((photo, index) => (
            <li key={photo}>
              <button
                type="button"
                aria-label={`Ver la foto ${index + 1} de ${count}`}
                aria-pressed={index === shown}
                onClick={() => setShown(index)}
              >
                <img src={photo} alt="" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
