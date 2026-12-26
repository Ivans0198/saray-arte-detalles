import { describe, expect, it } from "vitest";
import { formatCop, priceView } from "../../app/lib/price";

describe("formatCop", () => {
  it("writes pesos with a dot for thousands and no decimals", () => {
    expect(formatCop(12000)).toBe("$12.000");
    expect(formatCop(1250000)).toBe("$1.250.000");
  });
});

describe("priceView", () => {
  it("shows only the price when there is no discount", () => {
    expect(priceView({ price: 45000, discountPrice: null })).toEqual({
      current: "$45.000",
      previous: null,
    });
  });

  it("shows the new price and keeps the previous one to strike through", () => {
    expect(priceView({ price: 18000, discountPrice: 15000 })).toEqual({
      current: "$15.000",
      previous: "$18.000",
    });
  });
});
