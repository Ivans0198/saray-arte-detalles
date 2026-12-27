import { Form, Link } from "react-router";
import type { CategoryWithCount } from "../lib/categories.server";
import { FormField } from "./form-field";
import { Modal, ModalActions } from "./modal";

export function countText(count: number): string {
  if (count === 0) return "Sin productos";
  return count === 1 ? "1 producto" : `${count} productos`;
}

function MoveButton({
  category,
  place,
  isDisabled,
  direction,
}: {
  category: CategoryWithCount;
  place: number;
  isDisabled: boolean;
  direction: "up" | "down";
}) {
  const verb = direction === "up" ? "Subir" : "Bajar";
  return (
    <button
      name="place"
      value={place}
      data-action={direction}
      disabled={isDisabled}
      aria-label={`${verb} ${category.name}`}
    >
      {direction === "up" ? "↑" : "↓"}
    </button>
  );
}

function RenameForm({
  category,
  error,
  typed,
  onCancel,
}: {
  category: CategoryWithCount;
  error: string | undefined;
  typed: string | undefined;
  onCancel: () => void;
}) {
  return (
    <Form method="post" className="category-rename" noValidate>
      <input type="hidden" name="intent" value="rename" />
      <input type="hidden" name="id" value={category.id} />
      <FormField label={`Nombre nuevo de «${category.name}»`} error={error}>
        {(control) => (
          <input
            {...control}
            name="name"
            defaultValue={typed ?? category.name}
            autoComplete="off"
            autoFocus
          />
        )}
      </FormField>
      <button className="button button-primary">Guardar</button>
      <button
        type="button"
        className="button button-outline"
        onClick={onCancel}
      >
        Cancelar
      </button>
    </Form>
  );
}

interface CategoryRowProps {
  category: CategoryWithCount;
  place: number;
  isLast: boolean;
  /** Si se está cambiando el nombre, lo escrito y su error si llegó uno. */
  rename: { error?: string; typed?: string } | null;
  onRename: () => void;
  onCancelRename: () => void;
  onDelete: () => void;
}

export function CategoryRow({
  category,
  place,
  isLast,
  rename,
  onRename,
  onCancelRename,
  onDelete,
}: CategoryRowProps) {
  const { id, name, productCount } = category;
  if (rename) {
    return (
      <li data-category={id}>
        <RenameForm
          category={category}
          error={rename.error}
          typed={rename.typed}
          onCancel={onCancelRename}
        />
      </li>
    );
  }
  return (
    <li data-category={id}>
      <p className="category-name">{name}</p>
      <p className="category-count">{countText(productCount)}</p>
      <div className="category-actions">
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="move" />
          <input type="hidden" name="id" value={id} />
          <MoveButton
            category={category}
            place={place - 1}
            isDisabled={place === 0}
            direction="up"
          />
          <MoveButton
            category={category}
            place={place + 1}
            isDisabled={isLast}
            direction="down"
          />
        </Form>
        <button
          type="button"
          data-action="rename"
          aria-label={`Renombrar ${name}`}
          onClick={onRename}
        >
          Renombrar
        </button>
        <button
          type="button"
          data-action="delete"
          aria-label={`Eliminar ${name}`}
          onClick={onDelete}
        >
          Eliminar
        </button>
      </div>
    </li>
  );
}

/** Confirma antes de eliminar, o dice qué falta para poder hacerlo. */
export function DeleteCategory({
  category: { id, name, productCount },
  onConfirm,
  onClose,
}: {
  category: CategoryWithCount;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (productCount > 0) {
    return (
      <Modal title={`«${name}» tiene productos`} onClose={onClose}>
        <p>
          Para eliminarla, mueve antes a otra categoría{" "}
          {productCount === 1
            ? "el producto que tiene."
            : `los ${productCount} productos que tiene.`}
        </p>
        <ModalActions>
          <Link to={`/admin?categoria=${id}`} className="button button-primary">
            Ver sus productos
          </Link>
          <button className="button button-outline">Cerrar</button>
        </ModalActions>
      </Modal>
    );
  }
  return (
    <Modal title={`¿Eliminar «${name}»?`} onClose={onClose}>
      <p>No tiene productos. Después no se puede recuperar.</p>
      <ModalActions>
        <button className="button button-outline">Cancelar</button>
        <button className="button button-primary" onClick={onConfirm}>
          Eliminar
        </button>
      </ModalActions>
    </Modal>
  );
}
