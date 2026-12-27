import { describe, expect, it } from "vitest";
import { textKey, uniqueSlug } from "../../app/lib/text";

describe("textKey", () => {
  it.each([
    ["Imán Guatapé", "iman guatape"],
    ["  Tazas   y  pocillos ", "tazas y pocillos"],
    ["PIÑATA", "pinata"],
    ["", ""],
  ])("turns %j into %j", (text, key) => {
    expect(textKey(text)).toBe(key);
  });
});

describe("uniqueSlug", () => {
  it("builds the address from the name", () => {
    expect(uniqueSlug("Imán chiva «Toma pues pa’ vos»", [])).toBe(
      "iman-chiva-toma-pues-pa-vos",
    );
  });

  it("numbers a repeated name with the first free number", () => {
    expect(uniqueSlug("Imán", ["iman"])).toBe("iman-2");
    expect(uniqueSlug("Imán", ["iman", "iman-2", "iman-4"])).toBe("iman-3");
  });

  it("gives an address to a name without letters or numbers", () => {
    expect(uniqueSlug("¡!", [])).toBe("producto");
  });
});
