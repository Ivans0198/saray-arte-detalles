import { useId } from "react";
import type { Category } from "../lib/categories.server";
import {
  AVAILABILITIES,
  AVAILABILITY_LABELS,
  BADGES,
  CHECKED,
  MAX_DESCRIPTION_LENGTH,
  MAX_DETAIL_LENGTH,
  MAX_NAME_LENGTH,
  PLACES,
  type ProductErrors,
  type ProductInput,
} from "../lib/product-rules";
import { FormField } from "./form-field";

interface FieldsProps {
  initial: ProductInput;
  errors: ProductErrors;
}

interface TextProps extends FieldsProps {
  name: keyof ProductInput;
  label: string;
  hint?: string;
  maxLength?: number;
  inputMode?: "numeric";
}

function TextField({
  name,
  label,
  hint,
  initial,
  errors,
  ...input
}: TextProps) {
  return (
    <FormField label={label} error={errors[name]} {...(hint && { hint })}>
      {(control) => (
        <input
          {...control}
          {...input}
          name={name}
          type="text"
          autoComplete="off"
          defaultValue={initial[name]}
        />
      )}
    </FormField>
  );
}

interface Option {
  value: string;
  label: string;
}

interface SelectProps extends FieldsProps {
  name: keyof ProductInput;
  label: string;
  options: Option[];
}

function SelectField({ name, label, options, initial, errors }: SelectProps) {
  return (
    <FormField label={label} error={errors[name]}>
      {(control) => (
        <select {...control} name={name} defaultValue={initial[name]}>
          {options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
}

const CHOOSE: Option = { value: "", label: "Elige…" };
const asOption = (text: string): Option => ({ value: text, label: text });

export function InformationFields(fields: FieldsProps) {
  return (
    <section className="form-card">
      <h2>Información</h2>
      <TextField
        {...fields}
        name="name"
        label="Nombre"
        maxLength={MAX_NAME_LENGTH}
      />
      <FormField
        label="Descripción (opcional)"
        error={fields.errors.description}
      >
        {(control) => (
          <textarea
            {...control}
            name="description"
            rows={5}
            maxLength={MAX_DESCRIPTION_LENGTH}
            placeholder="Qué es, quién lo hace, de dónde viene"
            defaultValue={fields.initial.description}
          />
        )}
      </FormField>
      <div className="form-pair">
        <TextField
          {...fields}
          name="material"
          label="Material (opcional)"
          maxLength={MAX_DETAIL_LENGTH}
        />
        <TextField
          {...fields}
          name="size"
          label="Medidas (opcional)"
          maxLength={MAX_DETAIL_LENGTH}
        />
      </div>
      <SelectField
        {...fields}
        name="place"
        label="Lugar"
        options={[CHOOSE, ...PLACES.map(asOption)]}
      />
    </section>
  );
}

export function SaleFields({
  categories,
  ...fields
}: FieldsProps & { categories: Category[] }) {
  return (
    <section className="form-card">
      <h2>Venta</h2>
      <TextField
        {...fields}
        name="price"
        label="Precio (COP)"
        inputMode="numeric"
      />
      <TextField
        {...fields}
        name="discountPrice"
        label="Precio con descuento (opcional)"
        hint="Es lo que paga el cliente. El precio de arriba sale tachado."
        inputMode="numeric"
      />
      <SelectField
        {...fields}
        name="categoryId"
        label="Categoría"
        options={[
          CHOOSE,
          ...categories.map(({ id, name }) => ({
            value: String(id),
            label: name,
          })),
        ]}
      />
      <SelectField
        {...fields}
        name="availability"
        label="Disponibilidad"
        options={AVAILABILITIES.map((value) => ({
          value,
          label: AVAILABILITY_LABELS[value],
        }))}
      />
      <SelectField
        {...fields}
        name="badge"
        label="Etiqueta"
        options={[{ value: "", label: "Ninguna" }, ...BADGES.map(asOption)]}
      />
    </section>
  );
}

interface CheckProps extends FieldsProps {
  name: keyof ProductInput;
  label: string;
  hint: string;
}

function CheckField({ name, label, hint, initial, errors }: CheckProps) {
  const noteId = useId();
  const error = errors[name];
  return (
    <div className="check-field">
      <label>
        <input
          type="checkbox"
          name={name}
          value={CHECKED}
          defaultChecked={initial[name] === CHECKED}
          aria-invalid={error ? true : undefined}
          aria-describedby={noteId}
        />
        {label}
      </label>
      <p id={noteId} className={error ? "field-error" : "field-hint"}>
        {error ?? hint}
      </p>
    </div>
  );
}

export function HighlightFields(fields: FieldsProps) {
  return (
    <section className="form-card">
      <h2>Dónde se muestra</h2>
      <p className="field-hint">
        Sale en la portada mientras el producto esté visible en la tienda.
      </p>
      <CheckField
        {...fields}
        name="isTop"
        label="En «Los más pedidos» de la portada"
        hint="Caben hasta cuatro."
      />
      <CheckField
        {...fields}
        name="isWeekly"
        label="Pieza de la semana"
        hint="Hay una sola: esta reemplaza a la anterior."
      />
    </section>
  );
}
