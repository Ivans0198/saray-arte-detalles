import { describe, expect, it } from "vitest";
import {
  EMPTY_PRODUCT_INPUT,
  readProductInput,
  toProductInput,
} from "../../app/lib/product-input";
import {
  type ProductValues,
  validateProduct,
} from "../../app/lib/product-rules";

const MUG: ProductValues = {
  name: "Pocillo",
  description: "",
  material: "",
  size: "",
  place: "Medellín",
  categoryId: 3,
  availability: "in_stock",
  badge: null,
  price: 1250000,
  discountPrice: null,
  isWeekly: false,
  isTop: false,
};

describe("product input", () => {
  it("writes a product the way the form shows it", () => {
    expect(toProductInput({ ...MUG, discountPrice: 18000 })).toMatchObject({
      categoryId: "3",
      badge: "",
      price: "1.250.000",
      discountPrice: "18.000",
    });
  });

  it("saves the same product when nothing was changed", () => {
    expect(validateProduct(toProductInput(MUG))).toEqual({
      ok: true,
      values: MUG,
    });
  });

  it("reads only the fields of a product, and the missing ones as empty", () => {
    const form = new FormData();
    form.set("name", "Pocillo");
    form.set("visible", "1");
    expect(readProductInput(form)).toEqual({
      ...EMPTY_PRODUCT_INPUT,
      name: "Pocillo",
      availability: "",
    });
  });
});
