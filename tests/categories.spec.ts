import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectDialogScreen,
  expectNoOverflow,
  expectScreen,
  goOffline,
  signIn,
  waitForHydration,
  waitForSaved,
} from "./support/panel";

// Los que cambian categorías llevan @cambia, y cada uno crea las suyas.
const CHANGES = { tag: "@cambia" };
const EMPTY = "Recuerdos y detalles para toda la casa";

async function openCategories(page: Page): Promise<void> {
  await signIn(page);
  await page.goto("/admin/categorias");
  await waitForHydration(page);
}

const rows = (page: Page) =>
  page.getByRole("list", { name: "Categorías" }).getByRole("listitem");
const row = (page: Page, name: string) =>
  rows(page).filter({ has: page.getByText(name, { exact: true }) });
const newName = (page: Page) => page.getByLabel("Nueva categoría");
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

async function add(page: Page, name: string): Promise<void> {
  await newName(page).fill(name);
  await press(page, "Agregar");
  await expect(page.getByText(`Se agregó «${name}»`)).toBeVisible();
}

/** Envía la acción sobre otra categoría, como si esta cambiara en otro lado. */
async function sendAs(page: Page, id: string): Promise<void> {
  await page.route("**/admin/categorias.data*", async (route) => {
    const sent = route.request().postData();
    if (sent === null) return route.continue();
    const form = new URLSearchParams(sent);
    form.set("id", id);
    return route.continue({ postData: form.toString() });
  });
}

/** Entrega la página sin categorías: la base de los tests siempre tiene. */
async function serveNoCategories(page: Page): Promise<void> {
  await page.route("**/admin/categorias.data*", async (route) => {
    const response = await route.fetch();
    // Una lista plana donde cada clave y cada valor es la posición de otro.
    const values = JSON.parse(await response.text()) as unknown[];
    const key = `_${values.indexOf("categories")}`;
    const owner = values.find(
      (value): value is Record<string, number> =>
        typeof value === "object" && value !== null && key in value,
    );
    values[owner?.[key] ?? -1] = [];
    await route.fulfill({ response, body: `${JSON.stringify(values)}\n` });
  });
}

test("categories need a session", async ({ page, request }) => {
  await page.goto("/admin/categorias");
  await expect(page).toHaveURL("/admin/ingresar?volver=%2Fadmin%2Fcategorias");
  const response = await request.post("/admin/categorias", {
    form: { intent: "create", name: "Intrusa" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
});

test("a strange order is refused", async ({ page }) => {
  await signIn(page);
  for (const [form, status] of [
    [{ intent: "otra", id: "1" }, 400],
    [{ intent: "move", id: "1", place: "x" }, 400],
    [{ intent: "move", id: "9999", place: "0" }, 404],
    [{ intent: "rename", id: "9999", name: "Otra" }, 404],
    [{ intent: "delete", id: "1" }, 409],
  ] as const) {
    const response = await page.request.post("/admin/categorias", { form });
    expect(response.status(), JSON.stringify(form)).toBe(status);
  }
});

test(
  "a new category can be chosen for a product, renamed and not deleted",
  CHANGES,
  async ({ page }) => {
    await openCategories(page);
    await add(page, "Llaveros");
    await expect(newName(page)).toHaveValue("");
    await expect(newName(page)).toBeFocused();
    await expect(row(page, "Llaveros")).toContainText("Sin productos");

    await page.getByRole("link", { name: "Productos" }).click();
    await page.getByRole("link", { name: "Nuevo producto" }).click();
    await page.getByRole("textbox", { name: "Nombre" }).fill("Llavero chiva");
    await page.getByLabel("Lugar").selectOption("Guatapé");
    await page.getByLabel("Precio (COP)").fill("8.000");
    await page.getByLabel("Categoría").selectOption("Llaveros");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "Llavero chiva" }),
    ).toContainText("Llaveros");

    await page.getByRole("link", { name: "Categorías" }).click();
    await press(page, "Renombrar Llaveros");
    const field = page.getByLabel("Nombre nuevo de «Llaveros»");
    await expect(field).toBeFocused();
    await field.fill("Llaveros y colgantes");
    await field.press("Enter");
    await expect(
      page.getByRole("button", { name: "Renombrar Llaveros y colgantes" }),
    ).toBeFocused();
    await expect(row(page, "Llaveros y colgantes")).toContainText("1 producto");

    // La respuesta siguiente no vuelve a abrir el formulario.
    await add(page, "Otra después de renombrar");
    await expect(page.getByLabel("Nombre nuevo")).toHaveCount(0);

    await press(page, "Eliminar Llaveros y colgantes");
    await expect(page.getByRole("dialog")).toContainText(
      "el producto que tiene",
    );
    await page.getByRole("link", { name: "Ver sus productos" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "Llavero chiva" }),
    ).toContainText("Llaveros y colgantes");
  },
);

test(
  "an empty category is deleted after confirming",
  CHANGES,
  async ({ page }) => {
    await openCategories(page);
    await add(page, "Pasajera");
    await press(page, "Eliminar Pasajera");
    await press(page, "Cancelar");
    await expect(row(page, "Pasajera")).toBeVisible();

    await press(page, "Eliminar Pasajera");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Eliminar" })
      .click();
    await expect(page.getByText("Se eliminó la categoría")).toBeVisible();
    await expect(row(page, "Pasajera")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  },
);

test("a category is moved with the keyboard", CHANGES, async ({ page }) => {
  await openCategories(page);
  await add(page, "Movediza");
  const up = page.getByRole("button", { name: "Subir Movediza" });
  const isAbove = async () => {
    const names = await rows(page).locator(".category-name").allTextContents();
    return names.indexOf("Movediza") < names.indexOf(EMPTY);
  };
  await up.focus();
  // Otros tests agregan categorías a la vez: puede hacer falta más de un paso.
  await expect(async () => {
    if (await isAbove()) return;
    await expect(up).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await isAbove()).toBe(true);
  }).toPass();
  await expect(up).toBeFocused();
  await page.reload();
  expect(await isAbove()).toBe(true);
});

test("a repeated name says so and the row stays open", async ({ page }) => {
  await openCategories(page);
  await press(page, "Renombrar Platos");
  await page.getByLabel("Nombre nuevo de «Platos»").fill("imánes");
  await press(page, "Guardar");
  await expect(page.getByText("Ya hay una categoría")).toBeVisible();
  await expect(page.getByLabel("Nombre nuevo de «Platos»")).toHaveValue(
    "imánes",
  );
  await press(page, "Cancelar");
  await expect(row(page, "Platos")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Renombrar Platos" }),
  ).toBeFocused();
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`categories @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`);
    }
    async function expectGoodDialog(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectDialogScreen(page, `${screen}-${name}`);
    }

    test("list", async ({ page }) => {
      await openCategories(page);
      await expect(rows(page)).toHaveCount(5);
      await expectGoodScreen(page, "categorias");
    });

    test("repeated", async ({ page }) => {
      await openCategories(page);
      await newName(page).fill("imanes");
      await press(page, "Agregar");
      await expect(page.getByText("Ya hay una categoría")).toBeVisible();
      await expect(newName(page)).toBeFocused();
      await expectGoodScreen(page, "categorias-repetida");
    });

    test("renaming, with an error", async ({ page }) => {
      await openCategories(page);
      await press(page, `Renombrar ${EMPTY}`);
      await page.getByLabel("Nombre nuevo").fill("a".repeat(41));
      await press(page, "Guardar");
      await expect(page.getByText("Usa 40 caracteres")).toBeVisible();
      await expectGoodScreen(page, "categorias-renombrar");
    });

    test("confirming to delete", async ({ page }) => {
      await openCategories(page);
      await press(page, `Eliminar ${EMPTY}`);
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectGoodDialog(page, "categorias-eliminar");
    });

    test("one with products", async ({ page }) => {
      await openCategories(page);
      await press(page, "Eliminar Tazas y pocillos");
      await expect(page.getByRole("dialog")).toContainText("los 5 productos");
      await expectGoodDialog(page, "categorias-con-productos");
    });

    test("saving, a second press does nothing", async ({ page }) => {
      await openCategories(page);
      let sent = 0;
      // Se queda sin respuesta: sigue guardando.
      await page.route("**/*.data*", () => {
        sent += 1;
      });
      await newName(page).fill("Llaveros");
      await press(page, "Agregar");
      await expect(page.getByText("Guardando…")).toBeAttached();
      await page
        .getByRole("button", { name: "Agregar" })
        .dispatchEvent("click");
      await expectGoodScreen(page, "categorias-guardando");
      expect(sent).toBe(1);
    });

    test("done", async ({ page }) => {
      await openCategories(page);
      // Con su mismo nombre: guarda sin cambiar la lista.
      await press(page, "Renombrar Platos");
      await press(page, "Guardar");
      await expect(page.getByText("Ahora se llama «Platos»")).toBeVisible();
      await waitForSaved(page);
      await expectGoodScreen(page, "categorias-guardada");
    });

    test("none", async ({ page }) => {
      await signIn(page);
      await page.goto("/admin/cuenta");
      await waitForHydration(page);
      await serveNoCategories(page);
      const menu = page.getByRole("button", { name: "Menú" });
      if (await menu.isVisible()) await menu.click();
      await page.getByRole("link", { name: "Categorías" }).click();
      await expect(page.getByText("Todavía no hay categorías")).toBeVisible();
      await expectGoodScreen(page, "categorias-vacia");
    });

    test("one that got products on another device", async ({ page }) => {
      await openCategories(page);
      await sendAs(page, "1");
      await press(page, `Eliminar ${EMPTY}`);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Eliminar" })
        .click();
      await expect(page.getByRole("alert")).toContainText(
        "No se eliminó: tiene 5 productos",
      );
      await expectGoodScreen(page, "categorias-no-eliminada");
    });

    test("one deleted on another device", async ({ page }) => {
      await openCategories(page);
      await sendAs(page, "9999");
      await press(page, "Bajar Imanes");
      await expect(page.getByRole("alert")).toContainText("ya no existe");
      await expectGoodScreen(page, "categorias-ya-no-existe");
    });

    test("without connection", async ({ page }) => {
      await openCategories(page);
      await newName(page).fill("Llaveros");
      await goOffline(page);
      await press(page, "Agregar");
      await expect(page.getByRole("alert")).toContainText(
        "Puede que no se haya guardado",
      );
      await expect(newName(page)).toHaveValue("Llaveros");
      await expectGoodScreen(page, "categorias-sin-conexion");
    });
  });
}
