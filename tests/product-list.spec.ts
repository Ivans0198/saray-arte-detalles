import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  goOffline,
  signIn,
  waitForHydration,
} from "./support/panel";

const HIDDEN_WITHOUT_PHOTO = "Producto de prueba oculto y sin foto";

async function openList(page: Page, query = ""): Promise<void> {
  await signIn(page);
  await page.goto(`/admin${query}`);
  await waitForHydration(page);
}

const names = (page: Page) => page.locator(".admin-name").allTextContents();

function visibility(page: Page, name: string) {
  return page.getByRole("checkbox", {
    name: `Mostrar en la tienda: ${name}`,
    exact: true,
  });
}

test("searching ignores accents and capitals", async ({ page }) => {
  await openList(page);
  await page.getByLabel("Buscar producto").pressSequentially("GUACAMÁYA");
  await expect(page).toHaveURL(/q=GUACAM/);
  await expect
    .poll(() => names(page))
    .toEqual(["Imán guacamaya «Aquí te traje mor»"]);
  await expect(page.getByLabel("Buscar producto")).toBeFocused();
});

test("searching works without connection", async ({ page }) => {
  await openList(page);
  await goOffline(page);
  await page.getByLabel("Buscar producto").fill("chiva");
  await expect
    .poll(() => names(page))
    .toEqual(["Imán chiva «Toma pues pa’ vos»"]);
});

test("a category shows only its products", async ({ page }) => {
  await openList(page);
  await page.getByLabel("Categoría").selectOption("Imanes de guitarra");
  await expect
    .poll(() => names(page))
    .toEqual([
      "Imanes guitarra de Medellín (juego de 4)",
      "Imanes guitarra de Guatapé",
      expect.stringContaining("Producto de prueba agotado"),
    ]);
  await page.reload();
  await expect(page.getByLabel("Categoría")).toHaveValue("2");
});

test("without results it says so and the filters can be removed", async ({
  page,
}) => {
  await openList(page);
  await page.getByLabel("Buscar producto").fill("zapatos");
  await expect(page.getByText("Ningún producto coincide")).toBeVisible();
  await page.getByRole("link", { name: "Quitar los filtros" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByLabel("Buscar producto")).toHaveValue("");
  expect((await names(page)).length).toBeGreaterThan(10);
});

test("the counters say how many are published, sold out and hidden", async ({
  page,
}) => {
  await openList(page, "?q=chiva");
  const counter = (label: string) =>
    page.locator(".product-counters div").filter({ hasText: label });
  await expect(counter("Publicados")).toContainText("14");
  await expect(counter("Agotados")).toContainText("2");
  await expect(counter("Ocultos")).toContainText("2");
});

test(
  "a product is hidden and shown from the list",
  { tag: "@cambia" },
  async ({ page, browser }) => {
    const name = "Tacita con plato «Un detallito de Medellín»";
    const store = await browser.newPage();
    const inStore = store.getByRole("listitem").filter({ hasText: name });
    await openList(page, "?q=tacita");
    await expect(visibility(page, name)).toBeChecked();

    await visibility(page, name).click();
    await expect(visibility(page, name)).not.toBeChecked();
    await expect(visibility(page, name)).toBeEnabled();
    await expect(page).toHaveURL(/q=tacita/);
    // Una búsqueda que también encuentra otros: caben en una página.
    await store.goto("/tienda?q=detallito");
    await expect(store.getByRole("listitem").first()).toBeVisible();
    await expect(inStore).toHaveCount(0);

    await visibility(page, name).press("Space");
    await expect(visibility(page, name)).toBeChecked();
    await expect(visibility(page, name)).toBeEnabled();
    await store.reload();
    await expect(inStore).toHaveCount(1);
  },
);

test("a stranger cannot change what the store shows", async ({ request }) => {
  const response = await request.post("/admin?index", {
    form: { id: "1", visible: "0" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toContain("/admin/ingresar");
});

test("an unknown product or a strange order is refused", async ({ page }) => {
  await signIn(page);
  const send = async (form: Record<string, string>) =>
    (await page.request.post("/admin?index", { form })).status();
  expect(await send({ id: "99999", visible: "1" })).toBe(404);
  expect(await send({ id: "1" })).toBe(400);
  expect(await send({ id: "abc", visible: "1" })).toBe(404);
});

test.describe("before the page finishes loading", () => {
  test.use({ javaScriptEnabled: false });

  test("the list is filtered and says why a product is not shown", async ({
    page,
  }) => {
    await signIn(page);
    await page.goto("/admin");
    await page.getByLabel("Buscar producto").fill("sin foto");
    await page.getByLabel("Categoría").selectOption("Platos");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page.locator(".admin-name")).toHaveCount(2);

    await visibility(page, HIDDEN_WITHOUT_PHOTO).click();
    await expect(page.getByRole("alert")).toHaveText(
      "No se puede mostrar: necesita al menos una foto.",
    );
    await expect(page.locator(".admin-name")).toHaveCount(2);
  });
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`product list @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`);
    }

    test("filtered", async ({ page }) => {
      await openList(page, "?q=guatape&categoria=1");
      await expect(page.locator(".admin-name")).toHaveCount(1);
      await expectGoodScreen(page, "productos-filtrados");
    });

    test("without results", async ({ page }) => {
      await openList(page, "?q=zapatos");
      await expectGoodScreen(page, "productos-sin-resultados");
    });

    test("a product without photos is not shown and says why", async ({
      page,
    }) => {
      await openList(page, "?q=sin+foto");
      await visibility(page, HIDDEN_WITHOUT_PHOTO).click();
      await expect(page.getByRole("alert")).toHaveText(
        "No se puede mostrar: necesita al menos una foto.",
      );
      await expect(visibility(page, HIDDEN_WITHOUT_PHOTO)).not.toBeChecked();
      await expectGoodScreen(page, "productos-falta-foto");
    });

    test("saving, a second press does nothing", async ({ page }) => {
      await openList(page, "?q=chiva");
      let sent = 0;
      // Se queda sin respuesta: la casilla sigue guardando.
      await page.route("**/*.data*", () => {
        sent += 1;
      });
      const toggle = page.getByRole("checkbox");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-disabled", "true");
      await toggle.dispatchEvent("click");
      await expect(toggle).not.toBeChecked();
      await expect(toggle).toHaveText("Ocultando…");
      await expectGoodScreen(page, "productos-guardando");
      expect(sent).toBe(1);
    });

    test("without connection", async ({ page }) => {
      await openList(page, "?q=chiva");
      await goOffline(page);
      await page.getByRole("checkbox").click();
      await expect(page.getByRole("alert")).toContainText(
        "Puede que no haya cambiado",
      );
      await expectGoodScreen(page, "productos-sin-conexion");
    });
  });
}
