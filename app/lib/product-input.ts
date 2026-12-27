import { formatThousands } from "./price";
import type { ProductInput, ProductValues } from "./product-rules";

/** Lo que muestra el formulario de un producto nuevo. */
export const EMPTY_PRODUCT_INPUT: ProductInput = {
  name: "",
  description: "",
  material: "",
  size: "",
  place: "",
  categoryId: "",
  availability: "in_stock",
  badge: "",
  price: "",
  discountPrice: "",
};

const FIELDS = Object.keys(EMPTY_PRODUCT_INPUT) as (keyof ProductInput)[];

/** Los campos de un formulario o de un borrador. Lo que falta queda vacío. */
export function readProductInput(source: {
  get: (name: string) => unknown;
}): ProductInput {
  const entries = FIELDS.map((name) => {
    const value = source.get(name);
    return [name, typeof value === "string" ? value : ""];
  });
  return Object.fromEntries(entries) as ProductInput;
}

/** Un producto guardado, escrito como lo muestra el formulario. */
export function toProductInput(values: ProductValues): ProductInput {
  const { discountPrice } = values;
  return {
    name: values.name,
    description: values.description,
    material: values.material,
    size: values.size,
    place: values.place,
    categoryId: String(values.categoryId),
    availability: values.availability,
    badge: values.badge ?? "",
    price: formatThousands(values.price),
    discountPrice: discountPrice === null ? "" : formatThousands(discountPrice),
  };
}

export function isSameInput(one: ProductInput, other: ProductInput): boolean {
  return FIELDS.every((name) => one[name] === other[name]);
}
