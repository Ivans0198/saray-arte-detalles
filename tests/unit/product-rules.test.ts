import { describe, expect, it } from "vitest";
import {
  parsePrice,
  validateProduct,
  type ProductInput,
} from "../../app/lib/product-rules";

const VALID: ProductInput = {
  name: "Imán chiva",
  description: "",
  material: "",
  size: "",
  place: "Medellín",
  categoryId: "1",
  availability: "in_stock",
  badge: "",
  price: "18.000",
  discountPrice: "",
  isWeekly: "",
  isTop: "",
};

function errorsOf(fields: Partial<ProductInput>): Record<string, string> {
  const result = validateProduct({ ...VALID, ...fields });
  return result.ok ? {} : result.errors;
}

describe("parsePrice", () => {
  it.each([
    ["18.000", 18000],
    ["18000", 18000],
    ["$1.250.000", 1250000],
    [" $ 18.000 ", 18000],
  ])("reads %j", (text, pesos) => {
    expect(parsePrice(text)).toBe(pesos);
  });

  it.each([
    "",
    "0",
    "-5",
    "18,5",
    "18.5",
    "1.80.00",
    "0.500",
    "mil",
    "1e5",
    "9".repeat(20),
  ])("refuses %j", (text) => {
    expect(parsePrice(text)).toBeNull();
  });
});

describe("validateProduct", () => {
  it("returns the clean values of a valid product", () => {
    const result = validateProduct({
      ...VALID,
      name: "  Imán chiva ",
      description: " Hecho a mano ",
      badge: "Nuevo",
      discountPrice: "15.000",
    });
    expect(result).toEqual({
      ok: true,
      values: {
        name: "Imán chiva",
        description: "Hecho a mano",
        material: "",
        size: "",
        place: "Medellín",
        categoryId: 1,
        availability: "in_stock",
        badge: "Nuevo",
        price: 18000,
        discountPrice: 15000,
        isWeekly: false,
        isTop: false,
      },
    });
  });

  it("leaves the badge and the discount empty when they are not set", () => {
    expect(validateProduct(VALID)).toMatchObject({
      ok: true,
      values: { badge: null, discountPrice: null },
    });
  });

  it("reports every wrong field at once", () => {
    const errors = errorsOf({
      name: " ",
      place: "",
      categoryId: "",
      price: "",
    });
    expect(Object.keys(errors).sort()).toEqual([
      "categoryId",
      "name",
      "place",
      "price",
    ]);
  });

  it.each([
    ["name", 120],
    ["description", 1000],
    ["material", 120],
    ["size", 120],
  ] as const)("limits %s to %i characters", (field, limit) => {
    expect(errorsOf({ [field]: "a".repeat(limit) })).toEqual({});
    expect(errorsOf({ [field]: "a".repeat(limit + 1) })).toHaveProperty(field);
  });

  it("counts a line break of the form as one character", () => {
    const description = `${"a".repeat(499)}\r\n${"b".repeat(500)}`;
    expect(validateProduct({ ...VALID, description })).toMatchObject({
      ok: true,
      values: { description: `${"a".repeat(499)}\n${"b".repeat(500)}` },
    });
  });

  it.each([
    ["place", "Bogotá"],
    ["availability", "soon"],
    ["badge", "Oferta"],
    ["categoryId", "1.5"],
    ["categoryId", "0"],
    ["price", "0"],
    ["discountPrice", "0"],
    ["discountPrice", "gratis"],
  ] as const)("refuses %s %j", (field, value) => {
    expect(Object.keys(errorsOf({ [field]: value }))).toEqual([field]);
  });

  it.each(["18.000", "18.001"])(
    "refuses a discount of %s on a price of 18.000",
    (discountPrice) => {
      expect(errorsOf({ discountPrice })).toEqual({
        discountPrice: "El descuento tiene que ser menor que el precio.",
      });
    },
  );

  it("does not blame the discount when the price is the wrong one", () => {
    expect(
      Object.keys(errorsOf({ price: "0", discountPrice: "15.000" })),
    ).toEqual(["price"]);
  });
});
