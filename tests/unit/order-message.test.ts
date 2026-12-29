import { describe, expect, it } from "vitest";
import {
  type OrderLine,
  type OrderProduct,
  reviewOrder,
} from "../../app/lib/order";
import {
  orderMessage,
  validateCustomer,
  whatsappUrl,
} from "../../app/lib/order-message";

const PRODUCTS: OrderProduct[] = [
  {
    id: 1,
    slug: "iman-chiva",
    name: "Imán chiva «Toma pues pa’ vos»",
    place: "Medellín",
    photo: "/a.jpg",
    price: 12000,
    discountPrice: null,
    availability: "in_stock",
  },
  {
    id: 2,
    slug: "pocillo",
    name: "Pocillo con plato «Un detallito de Medellín»",
    place: "Medellín",
    photo: "/b.jpg",
    price: 35000,
    discountPrice: 30000,
    availability: "made_to_order",
  },
  {
    id: 3,
    slug: "plato",
    name: "Plato agotado",
    place: "Guatapé",
    photo: "/c.jpg",
    price: 9000,
    discountPrice: null,
    availability: "sold_out",
  },
];
const line = (id: number, quantity: number): OrderLine => ({
  id,
  name: "Nombre viejo",
  quantity,
  price: 1,
});
const REVIEWED = reviewOrder(
  [line(1, 2), line(2, 1), line(3, 5), line(99, 1)],
  PRODUCTS,
);
const ANA = { name: " Ana ", city: "Bogotá", notes: "" };

describe("the message", () => {
  it("has every available product, today's total and the customer", () => {
    expect(orderMessage(REVIEWED, { ...ANA, notes: "Es para regalo\n" })).toBe(
      `¡Hola, Saray Arte & Detalles! Quiero hacer este pedido:
• 2 × Imán chiva «Toma pues pa’ vos»
• 1 × Pocillo con plato «Un detallito de Medellín» (por encargo)
Total: $54.000
Nombre: Ana · Ciudad: Bogotá
Notas: Es para regalo`,
    );
  });

  it("leaves out empty notes, and the customer when ordering one product", () => {
    expect(orderMessage(REVIEWED, ANA)).not.toContain("Notas");
    expect(orderMessage(REVIEWED)).toMatch(/Total: \$54\.000$/);
  });
});

describe("the WhatsApp address", () => {
  it("carries emojis, line breaks and signs as they are", () => {
    const message = "Es 100% para mamá 🎁 & papá\n¿Sí? #1 + 1 = 2";
    const url = new URL(whatsappUrl("573001234567", message));
    expect(url.origin + url.pathname).toBe("https://wa.me/573001234567");
    expect(url.searchParams.get("text")).toBe(message);
  });

  it("drops half an emoji instead of failing", () => {
    const url = new URL(whatsappUrl("57", "regalo \ud83c"));
    expect(url.searchParams.get("text")).toBe("regalo ");
  });
});

describe("the customer", () => {
  it("needs a name and a city", () => {
    expect(validateCustomer({ name: " ", city: "", notes: "" })).toEqual({
      name: "Escribe tu nombre.",
      city: "Escribe tu ciudad.",
    });
    expect(validateCustomer(ANA)).toEqual({});
  });
});
