import { listCategories } from "./categories.server";
import {
  type ProductInput,
  type ProductValidation,
  validateProduct,
} from "./product-rules";

/** Revisa los campos, y que la categoría elegida siga existiendo. */
export async function checkProduct(
  db: D1Database,
  input: ProductInput,
): Promise<ProductValidation> {
  const checked = validateProduct(input);
  if (!checked.ok) return checked;
  const categories = await listCategories(db);
  return categories.some(({ id }) => id === checked.values.categoryId)
    ? checked
    : { ok: false, errors: { categoryId: "Elige una categoría." } };
}
