import { beforeEach, describe, expect, it } from "vitest";
import { clearDraft, saveDraft, takeDraft } from "../../app/lib/product-draft";

const FIELDS = { name: "Pocillo", price: "18.000" };

/** Lo que usa el borrador de sessionStorage, que en Node no existe. */
function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

let storage: ReturnType<typeof memoryStorage>;
beforeEach(() => {
  storage = memoryStorage();
});

describe("product draft", () => {
  it("gives back what was typed", () => {
    saveDraft(storage, "/admin/productos/1", FIELDS);
    expect(takeDraft(storage, "/admin/productos/1")).toEqual(FIELDS);
  });

  it("gives it back only once", () => {
    saveDraft(storage, "/admin/productos/1", FIELDS);
    takeDraft(storage, "/admin/productos/1");
    expect(takeDraft(storage, "/admin/productos/1")).toBeNull();
  });

  it("does not mix products", () => {
    saveDraft(storage, "/admin/productos/1", FIELDS);
    expect(takeDraft(storage, "/admin/productos/2")).toBeNull();
    expect(takeDraft(storage, "/admin/productos/nuevo")).toBeNull();
  });

  it("forgets a draft that was already saved", () => {
    saveDraft(storage, "/admin/productos/1", FIELDS);
    clearDraft(storage, "/admin/productos/1");
    expect(takeDraft(storage, "/admin/productos/1")).toBeNull();
  });

  it("ignores something that is not a draft", () => {
    for (const text of ["{", "null", "[1]", '{"name":1}']) {
      storage.setItem("saray:borrador:/admin/productos/1", text);
      expect(takeDraft(storage, "/admin/productos/1")).toBeNull();
    }
  });

  it("does not stop saving when the browser blocks storage", () => {
    const blocked = {
      ...storage,
      setItem: () => {
        throw new DOMException("lleno", "QuotaExceededError");
      },
    };
    expect(() => saveDraft(blocked, "/admin", FIELDS)).not.toThrow();
  });
});
