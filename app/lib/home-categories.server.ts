import { type Category, listCategories } from "./categories.server";
import { listStoreProducts } from "./products.server";

export interface HomeCategory extends Category {
  /** La de su primer producto, en el orden de la tienda. */
  photo: string;
}

/** Las categorías que tienen algo que mostrar, en el orden del panel. */
export async function getHomeCategories(
  db: D1Database,
): Promise<HomeCategory[]> {
  const [categories, products] = await Promise.all([
    listCategories(db),
    listStoreProducts(db),
  ]);
  return categories.flatMap((category) => {
    const first = products.find(({ categoryId }) => categoryId === category.id);
    return first ? [{ ...category, photo: first.photo }] : [];
  });
}
