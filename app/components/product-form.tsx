import "../styles/product-form.css";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Form, Link, useLocation } from "react-router";
import type { Category } from "../lib/categories.server";
import type { Draft } from "../lib/product-draft";
import { isSameInput, readProductInput } from "../lib/product-input";
import type { SavedPhoto } from "../lib/product-photos.server";
import {
  type ProductErrors,
  type ProductInput,
  type ProductValues,
  validateProduct,
} from "../lib/product-rules";
import type { ProductProblem } from "../lib/product-submit";
import { useFocusFirstError } from "../lib/use-focus-first-error";
import { useIsSaving } from "../lib/use-is-saving";
import { usePhotos } from "../lib/use-photos";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";
import { Modal, ModalActions } from "./modal";
import { PhotoFields } from "./photo-fields";
import { ProductCard } from "./product-card";
import {
  HighlightFields,
  InformationFields,
  SaleFields,
} from "./product-fields";

interface ProductFormProps {
  title: string;
  /** Va bajo el título: qué pasa al guardar. */
  lead?: string;
  saveLabel: string;
  saved: ProductInput;
  photos: SavedPhoto[];
  categories: Category[];
  /** Con qué se reconoce este envío: el del producto nuevo o la versión leída. */
  receipt: { name: "submissionId" | "version"; value: string };
  draft: Draft | null;
  problem: ProductProblem | undefined;
  /** Va bajo «Venta»: lo que se puede hacer además de guardar. */
  aside?: ReactNode;
}

/** Un aviso que toma el foco: puede quedar lejos del botón que se pulsó. */
function Problem({ children }: { children: ReactNode }) {
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => notice.current?.focus(), []);
  return (
    <div ref={notice} role="alert" tabIndex={-1} className="form-error">
      {children}
    </div>
  );
}

function StaleProblem({
  version,
  isBusy,
  onDiscard,
}: {
  version: number;
  isBusy: boolean;
  onDiscard: () => void;
}) {
  const { pathname } = useLocation();
  return (
    <Problem>
      <p>
        Este producto cambió mientras lo editabas, quizá en otro dispositivo.
        Tus últimos cambios no se han guardado.
      </p>
      <div className="form-error-actions">
        <button
          className="button button-outline"
          name="replaceVersion"
          value={version}
          disabled={isBusy}
        >
          Reemplazar con lo mío
        </button>
        <Link to={pathname} reloadDocument onClick={onDiscard}>
          Descartar lo mío y ver lo que cambió
        </Link>
      </div>
    </Problem>
  );
}

function Heading({ title, lead }: { title: string; lead: string | undefined }) {
  return (
    <header className="product-form-heading">
      <Link to="/admin">← Productos</Link>
      <h1>{title}</h1>
      {lead && <p className="admin-lead">{lead}</p>}
    </header>
  );
}

function Notices({
  draft,
  problem,
  isSaving,
  isPreparing,
  onDiscard,
}: {
  draft: Draft | null;
  problem: ProductProblem | undefined;
  isSaving: boolean;
  isPreparing: boolean;
  onDiscard: () => void;
}) {
  return (
    <div className="product-form-notices">
      {draft && !problem && (
        <p role="status" className="notice">
          {/* El orden solo se envía si se tocaron las fotos. */}
          {"photoOrder" in draft
            ? "Recuperamos lo que habías escrito, menos los cambios en las fotos. Hazlos de nuevo y guarda."
            : "Recuperamos lo que habías escrito. Revísalo y guarda."}
        </p>
      )}
      {problem?.kind === "failed" && !isSaving && (
        <Problem>
          Puede que no se haya guardado. Revisa tu conexión y vuelve a guardar.
        </Problem>
      )}
      {problem?.kind === "stale" && (
        <StaleProblem
          version={problem.version}
          isBusy={isSaving || isPreparing}
          onDiscard={onDiscard}
        />
      )}
    </div>
  );
}

function Actions({
  saveLabel,
  isSaving,
  isPreparing,
  onPreview,
}: {
  saveLabel: string;
  isSaving: boolean;
  isPreparing: boolean;
  onPreview: () => void;
}) {
  return (
    <div className="product-form-actions">
      <button
        type="button"
        className="button button-outline"
        onClick={onPreview}
      >
        Vista previa
      </button>
      <button
        className="button button-primary"
        disabled={isSaving || isPreparing}
      >
        {isSaving ? "Guardando…" : saveLabel}
      </button>
    </div>
  );
}

function DiscardQuestion({
  onKeep,
  onDiscard,
}: {
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <Modal title="¿Descartar los cambios?" onClose={onKeep}>
      <p>Lo que escribiste no se ha guardado.</p>
      <ModalActions>
        <button className="button button-primary">Seguir editando</button>
        <button
          type="button"
          className="button button-outline"
          onClick={onDiscard}
        >
          Descartar
        </button>
      </ModalActions>
    </Modal>
  );
}

function Preview({
  values,
  category,
  photo,
  onClose,
}: {
  values: ProductValues;
  category: string;
  photo: string | null;
  onClose: () => void;
}) {
  return (
    <Modal title="Vista previa" onClose={onClose}>
      <p>Así quedaría en la tienda. No se ha guardado.</p>
      <div className="preview-card">
        <ProductCard product={{ ...values, category, photo }} />
      </div>
      <ModalActions>
        <button className="button button-outline">Cerrar</button>
      </ModalActions>
    </Modal>
  );
}

/**
 * Los errores que se ven: los de la última respuesta o los de la vista previa,
 * según cuál fue después.
 */
function useErrors(problem: ProductProblem | undefined) {
  const [checked, setChecked] = useState<{
    after: ProductProblem | undefined;
    errors: ProductErrors;
  } | null>(null);
  const answered = problem?.kind === "invalid" ? problem.errors : null;
  const errors = checked?.after === problem ? checked?.errors : answered;
  return {
    errors: errors ?? null,
    showErrors: (found: ProductErrors) =>
      setChecked({ after: problem, errors: found }),
  };
}

export function ProductForm({
  title,
  lead,
  saveLabel,
  saved,
  photos: savedPhotos,
  categories,
  receipt,
  draft,
  problem,
  aside,
}: ProductFormProps) {
  const typed = draft && readProductInput(new Map(Object.entries(draft)));
  const answered = problem && "input" in problem ? problem.input : null;
  const initial = answered ?? typed ?? saved;
  const [hasTyped, setHasTyped] = useState(!isSameInput(initial, saved));
  const photosState = usePhotos(savedPhotos);
  const { photos, isPreparing } = photosState;
  const hasChanges = hasTyped || photosState.hasChanges || isPreparing;
  const [preview, setPreview] = useState<ProductValues | null>(null);
  const { errors, showErrors } = useErrors(problem);
  const { blocker, allowUnload } = useUnsavedChanges(hasChanges);
  const form = useFocusFirstError(errors);
  const isSaving = useIsSaving();

  function openPreview() {
    if (!form.current) return;
    const input = readProductInput(new FormData(form.current));
    const checked = validateProduct(input);
    showErrors(checked.ok ? {} : checked.errors);
    if (checked.ok) setPreview(checked.values);
  }

  return (
    <>
      <Form
        method="post"
        encType="multipart/form-data"
        ref={form}
        className="product-form"
        // Los errores los dice la app, en español y junto a cada campo.
        noValidate
        onChange={(event) => {
          const input = readProductInput(new FormData(event.currentTarget));
          setHasTyped(!isSameInput(input, saved));
        }}
      >
        {/* Enter en un campo usa el primer botón: que no sea «Reemplazar». */}
        <button hidden disabled={isSaving || isPreparing} />
        <Heading title={title} lead={lead} />
        <Notices
          draft={draft}
          problem={problem}
          isSaving={isSaving}
          isPreparing={isPreparing}
          onDiscard={allowUnload}
        />
        <input
          type="hidden"
          name={receipt.name}
          defaultValue={draft?.[receipt.name] ?? receipt.value}
        />
        <div className="product-form-columns">
          <div className="product-form-main">
            <InformationFields initial={initial} errors={errors ?? {}} />
            <PhotoFields state={photosState} error={errors?.photos} />
          </div>
          <div className="product-form-side">
            <SaleFields
              initial={initial}
              errors={errors ?? {}}
              categories={categories}
            />
            <HighlightFields initial={initial} errors={errors ?? {}} />
            {aside}
          </div>
        </div>
        <Actions
          saveLabel={saveLabel}
          isSaving={isSaving}
          isPreparing={isPreparing}
          onPreview={openPreview}
        />
      </Form>
      {preview && (
        <Preview
          values={preview}
          category={
            categories.find(({ id }) => id === preview.categoryId)?.name ?? ""
          }
          photo={photos[0]?.src ?? null}
          onClose={() => setPreview(null)}
        />
      )}
      {blocker.state === "blocked" && (
        <DiscardQuestion onKeep={blocker.reset} onDiscard={blocker.proceed} />
      )}
    </>
  );
}
