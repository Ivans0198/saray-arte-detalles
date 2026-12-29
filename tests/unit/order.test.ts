import { describe, expect, it } from "vitest";
import {
  type OrderLine,
  type OrderProduct,
  addToOrder,
  changedPrices,
  countUnits,
  orderTotals,
  parseOrder,
  removeFromOrder,
  reviewOrder,
  setQuantity,
  withCurrentPrices,
} from "../../app/lib/order";

const line = (changes: Partial<OrderLine> = {}): OrderLine => ({
  id: 3,
  name: "Imán chiva",
  quantity: 2,
  price: 12000,
  ...changes,
});

const product = (changes: Partial<OrderProduct> = {}): OrderProduct => ({
  id: 3,
  slug: "iman-chiva",
  name: "Imán chiva",
  place: "Medellín",
  photo: "/fotos/iman-chiva.jpg",
  price: 12000,
  discountPrice: null,
  availability: "in_stock",
  ...changes,
});

describe("changing the order", () => {
  it("adds up a product that was already there, without repeating it", () => {
    const order = [line(), line({ id: 4 })];
    expect(addToOrder(order, line({ quantity: 3, price: 15000 }))).toEqual([
      line({ quantity: 5, price: 15000 }),
      line({ id: 4 }),
    ]);
    expect(addToOrder(order, line({ id: 5 }))).toHaveLength(3);
  });

  it.each([
    [0, 1],
    [1, 1],
    [99, 99],
    [100, 99],
  ])("keeps a quantity of %i as %i", (asked, kept) => {
    expect(setQuantity([line()], 3, asked)).toEqual([line({ quantity: kept })]);
  });

  it("does not go over 99 when adding", () => {
    expect(addToOrder([line({ quantity: 98 })], line())).toEqual([
      line({ quantity: 99 }),
    ]);
  });

  it("removes only that product and counts units, not products", () => {
    const order = [line(), line({ id: 4, quantity: 1 })];
    expect(countUnits(order)).toBe(3);
    expect(removeFromOrder(order, 3)).toEqual([line({ id: 4, quantity: 1 })]);
  });
});

describe("the saved order", () => {
  it("comes back as it was", () => {
    expect(parseOrder(JSON.stringify([line()]))).toEqual([line()]);
  });

  it.each([
    ["nothing saved", null],
    ["text that is not JSON", "{"],
    ["something that is not a list", '{"id":3}'],
    ["a line without data", "[null]"],
    ["a quantity of zero", JSON.stringify([line({ quantity: 0 })])],
    ["half a unit", JSON.stringify([line({ quantity: 1.5 })])],
    ["a quantity over 99", JSON.stringify([line({ quantity: 100 })])],
    ["an id the store refuses", JSON.stringify([line({ id: -1 })])],
    ["an id that is too long", JSON.stringify([line({ id: 1e9 })])],
    ["a repeated product", JSON.stringify([line(), line()])],
  ])("is empty with %s", (_case, text) => {
    expect(parseOrder(text)).toEqual([]);
  });

  it("never has more products than the catalogue", () => {
    const lines = Array.from({ length: 301 }, (_, index) =>
      line({ id: index + 1 }),
    );
    expect(parseOrder(JSON.stringify(lines))).toHaveLength(300);
  });
});

describe("the order with today's products", () => {
  it("adds up with the price of today, with its discount", () => {
    const reviewed = reviewOrder(
      [line(), line({ id: 4, quantity: 1 })],
      [product({ discountPrice: 10000 }), product({ id: 4, price: 30000 })],
    );
    expect(reviewed.map(({ amount }) => amount)).toEqual([20000, 30000]);
    expect(orderTotals(reviewed)).toEqual({ units: 3, total: 50000 });
    expect(changedPrices(reviewed)).toEqual({ 3: 12000, 4: 12000 });
  });

  it("does not count what is sold out or gone", () => {
    const reviewed = reviewOrder(
      [line(), line({ id: 4 }), line({ id: 5, quantity: 1 })],
      [
        product({ availability: "sold_out", price: 1 }),
        product({ id: 5, availability: "made_to_order" }),
      ],
    );
    expect(reviewed.map(({ isAvailable }) => isAvailable)).toEqual([
      false,
      false,
      true,
    ]);
    expect(orderTotals(reviewed)).toEqual({ units: 1, total: 12000 });
    expect(changedPrices(reviewed)).toEqual({});
  });

  it("remembers today's prices, and leaves alone what is not available", () => {
    const gone = line({ id: 4 });
    expect(
      withCurrentPrices([line(), gone], [product({ price: 15000 })]),
    ).toEqual([line({ price: 15000 }), gone]);
  });
});
