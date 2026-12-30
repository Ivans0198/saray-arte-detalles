import { describe, expect, it } from "vitest";
import type { StoreProduct } from "../../app/lib/products.server";
import {
  type StoreQuery,
  browseProducts,
  isFiltered,
  pageNumbers,
  readStoreQuery,
  storeFacets,
  storePath,
} from "../../app/lib/store-query";

const MAGNETS = { id: 1, name: "Imanes" };
const CUPS = { id: 3, name: "Tazas y pocillos" };
const EMPTY = { id: 9, name: "Bolsos" };
const FACETS = {
  categories: [MAGNETS, CUPS],
  places: ["Medellín", "Guatapé"],
} as const;
const EVERYTHING: StoreQuery = {
  search: "",
  categoryIds: [],
  place: null,
  sort: "destacados",
  page: 1,
};

function product(id: number, fields: Partial<StoreProduct> = {}): StoreProduct {
  return {
    id,
    slug: `producto-${id}`,
    name: `Producto ${id}`,
    category: MAGNETS.name,
    categoryId: MAGNETS.id,
    place: "Medellín",
    availability: "in_stock",
    badge: null,
    photo: "/fotos/x.jpg",
    price: 10000,
    discountPrice: null,
    visible: true,
    ...fields,
  };
}

const read = (query: string) =>
  readStoreQuery(new URLSearchParams(query), FACETS);
const ids = (products: readonly StoreProduct[], query: Partial<StoreQuery>) =>
  browseProducts(products, { ...EVERYTHING, ...query }).products.map(
    ({ id }) => id,
  );
const many = (count: number) =>
  Array.from({ length: count }, (_, index) => product(index + 1));

describe("the address of a store search", () => {
  it("shows everything without parameters", () => {
    expect(read("")).toEqual(EVERYTHING);
  });

  it("reads every filter", () => {
    expect(
      read(
        "q=flor&categoria=1&categoria=3&lugar=Guatapé&orden=menor-precio&pagina=2",
      ),
    ).toEqual({
      search: "flor",
      categoryIds: [1, 3],
      place: "Guatapé",
      sort: "menor-precio",
      page: 2,
    });
  });

  it.each([
    ["a category that no longer exists", "categoria=9"],
    ["a category that is not a number", "categoria=imanes"],
    ["an unknown place", "lugar=Bogotá"],
    ["a place without products", "lugar=Comuna 13"],
    ["an unknown order", "orden=azar"],
    ["a page that is not a number", "pagina=dos"],
    ["a page below one", "pagina=0"],
    ["a page with decimals", "pagina=1.5"],
    ["a blank search", "q=%20%20"],
  ])("ignores %s", (_case, query) => {
    expect(read(query)).toEqual(EVERYTHING);
  });

  it("keeps a repeated category once", () => {
    expect(read("categoria=1&categoria=1").categoryIds).toEqual([1]);
  });

  it("cuts a search at 80 characters", () => {
    expect(read(`q=${"a".repeat(200)}`).search).toHaveLength(80);
  });

  it("writes only what is not the default", () => {
    expect(storePath(EVERYTHING)).toBe("/tienda");
    expect(storePath({ ...EVERYTHING, sort: "nuevos" })).toBe(
      "/tienda?orden=nuevos",
    );
  });

  it("reads back what it writes", () => {
    const query: StoreQuery = {
      search: "50% «mor» & más",
      categoryIds: [1, 3],
      place: "Medellín",
      sort: "mayor-precio",
      page: 3,
    };
    expect(read(storePath(query).split("?")[1] ?? "")).toEqual(query);
  });

  it.each([
    [{ search: "a" }, true],
    [{ categoryIds: [1] }, true],
    [{ place: "Medellín" as const }, true],
    [{ sort: "nuevos" as const, page: 2 }, false],
  ])("knows whether %o filters", (fields, expected) => {
    expect(isFiltered({ ...EVERYTHING, ...fields })).toBe(expected);
  });
});

describe("what a store search finds", () => {
  const magnet = product(1, { name: "Imán guacamaya", place: "Guatapé" });
  const cup = product(2, {
    name: "Pocillo con flores",
    category: CUPS.name,
    categoryId: CUPS.id,
  });
  const products = [magnet, cup];

  it.each([
    ["the name", "guacamaya", [1]],
    ["the category", "tazas", [2]],
    ["the place", "guatape", [1]],
    ["another case and without accents", "IMAN", [1]],
    ["every word, in any order", "flores pocillo", [2]],
    ["words of the name and the place", "guatapé imán", [1]],
    ["a sign that a pattern would read", "(.*", []],
    ["one word that is missing", "pocillo guatapé", []],
  ])("matches %s", (_case, search, expected) => {
    expect(ids(products, { search })).toEqual(expected);
  });

  it("joins the categories and crosses them with the place", () => {
    const other = product(3, { categoryId: EMPTY.id, place: "Guatapé" });
    expect(ids([...products, other], { categoryIds: [1, 3] })).toEqual([1, 2]);
    expect(
      ids([...products, other], { categoryIds: [1, 3], place: "Guatapé" }),
    ).toEqual([1]);
  });
});

describe("the order of a store search", () => {
  const cheapWithDiscount = product(1, { price: 90000, discountPrice: 5000 });
  const middle = product(2, { price: 20000 });
  const expensive = product(3, { price: 30000 });
  const products = [middle, cheapWithDiscount, expensive];

  it.each([
    ["destacados", [2, 1, 3]],
    ["menor-precio", [1, 2, 3]],
    ["mayor-precio", [3, 2, 1]],
    ["nuevos", [3, 2, 1]],
  ] as const)("sorts by %s", (sort, expected) => {
    expect(ids(products, { sort })).toEqual(expected);
  });

  it("does not change the list it receives", () => {
    ids(products, { sort: "nuevos" });
    expect(products.map(({ id }) => id)).toEqual([2, 1, 3]);
  });
});

describe("the pages of a store search", () => {
  it("shows twelve per page and counts them all", () => {
    expect(browseProducts(many(30), EVERYTHING)).toMatchObject({
      total: 30,
      page: 1,
      pageCount: 3,
      first: 1,
      last: 12,
    });
    expect(ids(many(30), { page: 3 })).toEqual([25, 26, 27, 28, 29, 30]);
  });

  it("shows the last page instead of one that is gone", () => {
    expect(browseProducts(many(13), { ...EVERYTHING, page: 9 })).toMatchObject({
      page: 2,
      first: 13,
      last: 13,
    });
  });

  it("is empty when nothing matches", () => {
    expect(browseProducts([], EVERYTHING)).toEqual({
      products: [],
      total: 0,
      page: 1,
      pageCount: 1,
      first: 0,
      last: 0,
    });
  });

  it.each([
    [1, 1, [1]],
    [2, 5, [1, 2, 3, 4, 5]],
    [1, 25, [1, 2, null, 25]],
    [10, 25, [1, null, 9, 10, 11, null, 25]],
    [25, 25, [1, null, 24, 25]],
    // Un hueco de una sola página muestra la página.
    [4, 25, [1, 2, 3, 4, 5, null, 25]],
  ])("on page %i of %i links %o", (page, count, expected) => {
    expect(pageNumbers(page, count)).toEqual(expected);
  });
});

describe("the filters the store offers", () => {
  it("are only the categories and places with products, in order", () => {
    const products = [
      product(1, { categoryId: CUPS.id, place: "Comuna 13" }),
      product(2, { categoryId: MAGNETS.id, place: "Medellín" }),
      product(3, { categoryId: MAGNETS.id, place: "Medellín" }),
    ];
    expect(storeFacets(products, [MAGNETS, EMPTY, CUPS])).toEqual({
      categories: [MAGNETS, CUPS],
      places: ["Medellín", "Comuna 13"],
    });
  });
});
