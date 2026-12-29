import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  waitForHydration,
} from "./support/panel";

const COMPLETE = "/tienda/pocillo-con-plato-medellin";
const NAME = "Pocillo con plato «Un detallito de Medellín»";
const DISCOUNTED = "/tienda/iman-guatape-lago";
const SOLD_OUT = "/tienda/prueba-agotado";
const MADE_TO_ORDER = "/tienda/prueba-por-encargo";

const title = (page: Page) => page.getByRole("heading", { level: 1 });
const mainPhoto = (page: Page) => page.locator(".gallery-photo");
const thumbnail = (page: Page, number: number) =>
  page.getByRole("button", { name: `Ver la foto ${number} de 3` });

/** Entrega la página sin sugerencias: la base de los tests siempre tiene. */
async function serveNoSuggestions(page: Page): Promise<void> {
  await page.route("**/tienda/*.data*", async (route) => {
    const response = await route.fetch();
    // Una lista plana donde cada clave y cada valor es la posición de otro.
    const values = JSON.parse(await response.text()) as unknown[];
    const key = `_${values.indexOf("suggestions")}`;
    const owner = values.find(
      (value): value is Record<string, number> =>
        typeof value === "object" && value !== null && key in value,
    );
    values[owner?.[key] ?? -1] = [];
    await route.fulfill({ response, body: `${JSON.stringify(values)}\n` });
  });
}

test("a visitor opens a product from the store and shares its address", async ({
  page,
}) => {
  await page.goto("/tienda");
  await page.getByRole("link", { name: NAME }).click();
  await expect(page).toHaveURL(COMPLETE);
  await expect(page).toHaveTitle(`${NAME} · Saray Arte & Detalles`);

  await page.reload();
  await expect(title(page)).toHaveText(NAME);
  for (const text of [
    "Pintado a mano",
    "$30.000",
    "Lo pintamos a mano",
    "Barro cocido",
    "9 × 12 cm",
    "Medellín, Antioquia",
    "En existencia",
  ]) {
    await expect(page.locator(".product-info")).toContainText(text);
  }
});

test("a click anywhere on the card opens the product", async ({ page }) => {
  await page.goto("/tienda");
  const card = page.getByRole("listitem").filter({ hasText: NAME });
  // Sobre la foto, lejos del nombre.
  await card.click({ position: { x: 40, y: 40 } });
  await expect(title(page)).toHaveText(NAME);
});

test("the photo changes with a click and with the keyboard", async ({
  page,
}) => {
  await page.goto(COMPLETE);
  await waitForHydration(page);
  await expect(mainPhoto(page)).toHaveAttribute(
    "src",
    "/fotos/pocillo-con-plato-medellin.jpg",
  );
  await thumbnail(page, 2).click();
  await expect(mainPhoto(page)).toHaveAttribute(
    "src",
    "/fotos/pocillo-con-plato-medellin-2.jpg",
  );
  await expect(thumbnail(page, 2)).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(mainPhoto(page)).toHaveAttribute("alt", `${NAME}, foto 3 de 3`);
});

test("a discount shows the previous price struck through", async ({ page }) => {
  await page.goto(DISCOUNTED);
  const info = page.locator(".product-info");
  await expect(info.locator("s")).toHaveText("$18.000");
  await expect(info.getByRole("strong")).toHaveText("$15.000");
});

test("it says when a product is sold out or made to order", async ({
  page,
}) => {
  const info = page.locator(".product-info");
  await page.goto(SOLD_OUT);
  await expect(info).toContainText("Agotado");
  await page.goto(MADE_TO_ORDER);
  await expect(info).toContainText("Por encargo");
});

test("a missing detail and a single photo leave no gap", async ({ page }) => {
  await page.goto(DISCOUNTED);
  await expect(title(page)).toBeVisible();
  await expect(page.getByText("Material")).toHaveCount(0);
  await expect(page.getByText("Medidas")).toHaveCount(0);
  await expect(page.locator(".product-text")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Más fotos" })).toHaveCount(0);
});

test("a suggestion opens its own product, from its first photo", async ({
  page,
}) => {
  await page.goto(COMPLETE);
  await waitForHydration(page);
  await thumbnail(page, 3).click();
  const suggestions = page.getByRole("region", {
    name: "También te puede gustar",
  });
  await expect(suggestions.getByRole("listitem")).toHaveCount(3);
  await expect(suggestions.getByRole("listitem").first()).toContainText(
    "Tazas y pocillos",
  );
  await suggestions
    .getByRole("link", { name: "Taza con plato «Con cariño de Medellín»" })
    .click();
  await expect(title(page)).toHaveText(
    "Taza con plato «Con cariño de Medellín»",
  );
  await expect(mainPhoto(page)).toHaveAttribute(
    "src",
    "/fotos/taza-con-plato-medellin.jpg",
  );
});

for (const slug of ["prueba-oculto", "prueba-sin-foto", "no-existe"]) {
  test(`${slug} answers that the product is not there`, async ({ page }) => {
    const response = await page.goto(`/tienda/${slug}`);
    expect(response?.status()).toBe(404);
    await expect(title(page)).toHaveText("Este producto ya no está");
    await expect(page.getByText("Producto de prueba")).toHaveCount(0);
    await page
      .getByRole("main")
      .getByRole("link", { name: "Ver la tienda" })
      .click();
    await expect(title(page)).toHaveText("La tienda");
  });
}

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`product detail @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`);
    }

    for (const [screen, path] of [
      ["detalle", COMPLETE],
      ["detalle-minimo", DISCOUNTED],
      ["detalle-agotado", SOLD_OUT],
      ["detalle-por-encargo", MADE_TO_ORDER],
      ["detalle-no-esta", "/tienda/no-existe"],
    ] as const) {
      test(screen, async ({ page }) => {
        await page.goto(path);
        await expectGoodScreen(page, screen);
      });
    }

    test("another photo", async ({ page }) => {
      await page.goto(COMPLETE);
      await waitForHydration(page);
      await thumbnail(page, 3).click();
      await expectGoodScreen(page, "detalle-otra-foto");
    });

    test("without suggestions", async ({ page }) => {
      await page.goto("/tienda");
      await waitForHydration(page);
      await serveNoSuggestions(page);
      await page.getByRole("link", { name: NAME }).click();
      await expect(title(page)).toHaveText(NAME);
      await expect(page.getByText("También te puede gustar")).toHaveCount(0);
      await expectGoodScreen(page, "detalle-sin-sugerencias");
    });
  });
}
