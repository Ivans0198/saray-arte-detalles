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
import { createPng } from "./support/photo-file";

const CHANGES = { tag: "@cambia" };
const VISIBLE_PRODUCT = "Imán Guatapé lago y Peñol";
const HIDDEN_PRODUCT = "Producto de prueba oculto";
const BLUE = [30, 80, 200] as const;

const row = (page: Page, name: string) =>
  page.getByRole("listitem").filter({ hasText: name });
const dialog = (page: Page) => page.getByRole("dialog");
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const pressInDialog = (page: Page, name: string) =>
  dialog(page).getByRole("button", { name, exact: true }).click();

async function openProduct(page: Page, name: string): Promise<void> {
  await page.goto("/admin");
  await page.getByRole("link", { name: `Editar ${name}`, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Editar producto" }),
  ).toBeVisible();
  await waitForHydration(page);
}

/** Crea un producto con foto, lo muestra en la tienda y abre su formulario. */
async function openNewVisible(page: Page, name: string): Promise<void> {
  await signIn(page);
  await page.goto("/admin/productos/nuevo");
  await waitForHydration(page);
  await page.getByRole("textbox", { name: "Nombre" }).fill(name);
  await page.getByLabel("Lugar").selectOption("Guatapé");
  await page.getByLabel("Precio (COP)").fill("18.000");
  await page.getByLabel("Categoría").selectOption("Platos");
  await page.getByLabel("Subir foto").setInputFiles({
    name: "azul.png",
    mimeType: "image/png",
    buffer: createPng([60, 40], BLUE),
  });
  await expect(
    page.getByRole("list", { name: "Fotos" }).getByRole("listitem"),
  ).toHaveCount(1);
  await press(page, "Guardar");
  await page.getByRole("checkbox", { name: `tienda: ${name}` }).click();
  await expect(row(page, name)).toContainText("Visible");
  await openProduct(page, name);
}

test("the question names the product and cancelling changes nothing", async ({
  page,
}) => {
  await signIn(page);
  await openProduct(page, VISIBLE_PRODUCT);
  await page.getByLabel("Material").fill("Sin guardar");
  await press(page, "Eliminar producto");
  await expect(dialog(page)).toContainText(VISIBLE_PRODUCT);
  await expect(dialog(page)).toContainText("no se puede deshacer");
  await expect(
    dialog(page).getByRole("button", { name: "Ocultar" }),
  ).toBeVisible();

  await pressInDialog(page, "Cancelar");
  await expect(dialog(page)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Eliminar producto" }),
  ).toBeFocused();
  await expect(page.getByLabel("Material")).toHaveValue("Sin guardar");
  await page.goto("/tienda?q=lago");
  await expect(page.getByText(VISIBLE_PRODUCT)).toBeVisible();
});

test("deleting needs a session", async ({ request }) => {
  const response = await request.post("/admin/productos/1", {
    form: { intent: "delete" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toContain("/admin/ingresar");
});

test(
  "deletes the product and its photo everywhere",
  CHANGES,
  async ({ page }) => {
    const name = "Plato para eliminar";
    await openNewVisible(page, name);
    const productUrl = page.url();
    const photo = await page
      .getByRole("list", { name: "Fotos" })
      .getByRole("img")
      .getAttribute("src");
    expect(photo).toContain("/media/");
    expect((await page.request.get(photo ?? "")).status()).toBe(200);

    // Lo que quedó sin guardar no detiene la salida.
    await page.getByLabel("Material").fill("Sin guardar");
    await press(page, "Eliminar producto");
    await pressInDialog(page, "Eliminar");
    await expect(page).toHaveURL("/admin");
    await expect(
      page.getByRole("heading", { name: "Productos", level: 1 }),
    ).toBeVisible();
    await expect(row(page, name)).toHaveCount(0);
    await page.goto("/tienda");
    await expect(page.getByText(name)).toHaveCount(0);
    expect(
      (await page.request.get(`${photo}?otra-vez`)).status(),
      "la foto sigue publicada",
    ).toBe(404);

    // Quien lo tenga abierto en otro dispositivo ve que ya no existe.
    await page.goto(productUrl);
    await expect(page.getByText("Este producto ya no existe")).toBeVisible();
  },
);

test("one deleted on another device says so", CHANGES, async ({ page }) => {
  await openNewVisible(page, "Plato eliminado dos veces");
  await page.request.post(page.url(), { form: { intent: "delete" } });
  await press(page, "Eliminar producto");
  await pressInDialog(page, "Eliminar");
  await expect(page.getByText("Este producto ya no existe")).toBeVisible();
});

test(
  "hiding does not cover up a change from another device",
  CHANGES,
  async ({ page }) => {
    await openNewVisible(page, "Plato oculto en dos dispositivos");
    await page.getByLabel("Material").fill("Desde este");
    const other = await page.context().newPage();
    await other.goto(page.url());
    await waitForHydration(other);
    await other.getByLabel("Precio (COP)").fill("25.000");
    await press(other, "Guardar cambios");
    await expect(other).toHaveURL("/admin");

    await press(page, "Eliminar producto");
    await pressInDialog(page, "Ocultar");
    await expect(page.getByText("Ya no se ve en la tienda")).toBeVisible();
    await press(page, "Guardar cambios");
    await expect(page.getByRole("alert")).toContainText(
      "cambió mientras lo editabas",
    );
  },
);

test(
  "hiding keeps what was recovered after signing in",
  CHANGES,
  async ({ page }) => {
    await openNewVisible(page, "Plato recuperado y oculto");
    await page.getByLabel("Material").fill("Barro");
    await page.context().clearCookies();
    await press(page, "Guardar cambios");
    await expect(page).toHaveURL(/\/admin\/ingresar\?volver=/);
    await signIn(page);
    await page.goto(
      new URL(page.url()).searchParams.get("volver") ?? "/no-volver",
    );
    await expect(page.getByText("Recuperamos lo que")).toBeVisible();

    await press(page, "Eliminar producto");
    await pressInDialog(page, "Ocultar");
    await expect(page.getByText("Ya no se ve en la tienda")).toBeVisible();
    await expect(page.getByLabel("Material")).toHaveValue("Barro");
    // Ya oculto, la pregunta no lo vuelve a ofrecer.
    await press(page, "Eliminar producto");
    await expect(dialog(page)).toContainText("Ya está oculto");
  },
);

test("hiding without connection says so", async ({ page }) => {
  await signIn(page);
  await openProduct(page, VISIBLE_PRODUCT);
  await goOffline(page);
  await press(page, "Eliminar producto");
  await pressInDialog(page, "Ocultar");
  await expect(page.getByRole("alert")).toContainText(
    "Puede que el producto siga igual",
  );
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`product delete @ ${name}`, () => {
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

    test("question", async ({ page }) => {
      await signIn(page);
      await openProduct(page, VISIBLE_PRODUCT);
      await press(page, "Eliminar producto");
      await expect(dialog(page)).toBeVisible();
      await expectGoodDialog(page, "producto-eliminar");
    });

    test("question for a hidden product", async ({ page }) => {
      await signIn(page);
      await openProduct(page, HIDDEN_PRODUCT);
      await press(page, "Eliminar producto");
      await expect(dialog(page)).toContainText("Ya está oculto");
      await expect(
        dialog(page).getByRole("button", { name: "Ocultar" }),
      ).toHaveCount(0);
      await expectGoodDialog(page, "producto-eliminar-oculto");
    });

    test("deleting, a second press does nothing", async ({ page }) => {
      await signIn(page);
      await openProduct(page, VISIBLE_PRODUCT);
      // Se queda sin respuesta: sigue eliminando.
      await page.route("**/admin/productos/*.data*", () => {});
      await press(page, "Eliminar producto");
      await pressInDialog(page, "Eliminar");
      const button = page.getByRole("button", { name: "Eliminando…" });
      await expect(button).toBeVisible();
      await button.dispatchEvent("click");
      await expect(dialog(page)).toHaveCount(0);
      await expectGoodScreen(page, "producto-eliminando");
    });

    test("hiding", async ({ page }) => {
      await signIn(page);
      await openProduct(page, VISIBLE_PRODUCT);
      // Se queda sin respuesta: sigue ocultando.
      await page.route("**/admin/productos/*.data*", () => {});
      await press(page, "Eliminar producto");
      await pressInDialog(page, "Ocultar");
      await expect(page.getByText("Ocultando…")).toBeVisible();
      await expectGoodScreen(page, "producto-ocultando");
    });

    test("without connection", async ({ page }) => {
      await signIn(page);
      await openProduct(page, VISIBLE_PRODUCT);
      await goOffline(page);
      await press(page, "Eliminar producto");
      await pressInDialog(page, "Eliminar");
      await expect(page.getByRole("alert")).toContainText(
        "Puede que el producto siga igual",
      );
      await expectGoodScreen(page, "producto-eliminar-sin-conexion");
    });

    test("hiding instead keeps what was typed", CHANGES, async ({ page }) => {
      const product = `Plato para ocultar ${name}`;
      await openNewVisible(page, product);
      await page.getByLabel("Material").fill("Cerámica");
      await press(page, "Eliminar producto");
      await pressInDialog(page, "Ocultar");
      await expect(page.getByText("Ya no se ve en la tienda")).toBeVisible();
      await expect(page.getByLabel("Material")).toHaveValue("Cerámica");
      await waitForSaved(page);
      await expectGoodScreen(page, "producto-ocultado");

      await press(page, "Guardar cambios");
      await expect(row(page, product)).toContainText("Oculto");
    });
  });
}
