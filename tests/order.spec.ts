import { type Page, expect, test } from "@playwright/test";
import type { OrderLine } from "../app/lib/order";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  goOffline,
  waitForHydration,
} from "./support/panel";

const CHIVA = "Imán chiva «Toma pues pa’ vos»";
const POCILLO = "Pocillo con plato «Un detallito de Medellín»";
const TO_ORDER = "Producto de prueba por encargo";

const line = (page: Page, name: string) =>
  page.getByRole("main").getByRole("listitem").filter({ hasText: name });
const summary = (page: Page) => page.getByRole("region", { name: "Resumen" });
/** Solo el aviso: la cantidad también es un estado para el navegador. */
const addedNotice = (page: Page) => page.locator(".add-to-order [role=status]");
const orderLink = (page: Page) =>
  page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: /^Mi pedido/ });

async function openProduct(page: Page, slug: string): Promise<void> {
  await page.goto(`/tienda/${slug}`);
  await waitForHydration(page);
}

async function add(page: Page, slug: string, quantity = 1): Promise<void> {
  await openProduct(page, slug);
  for (let count = 1; count < quantity; count++) {
    await page.getByRole("button", { name: "Agregar uno" }).click();
  }
  await page.getByRole("button", { name: "Agregar al pedido" }).click();
  await expect(addedNotice(page)).toContainText("en tu pedido");
}

async function openOrder(page: Page): Promise<void> {
  await page.goto("/pedido");
  await expect(page.getByText("Cargando tu pedido")).toHaveCount(0);
}

/** Deja el pedido como si lo hubiera armado otro día. */
async function changeSaved(
  page: Page,
  change: Partial<OrderLine>,
): Promise<void> {
  await page.evaluate((changes) => {
    const key = "saray.pedido.v1";
    const [first, ...rest] = JSON.parse(
      localStorage.getItem(key) ?? "[]",
    ) as object[];
    localStorage.setItem(
      key,
      JSON.stringify([{ ...first, ...changes }, ...rest]),
    );
  }, change);
}

test("adding counts the units and does not repeat the product", async ({
  page,
}) => {
  await openProduct(page, "iman-chiva");
  await expect(orderLink(page)).toHaveText("Mi pedido");
  await add(page, "iman-chiva", 2);
  await expect(addedNotice(page)).toContainText("Llevas 2");
  await expect(orderLink(page)).toHaveText("Mi pedido (2)");
  await page.getByRole("button", { name: "Agregar al pedido" }).click();
  await expect(addedNotice(page)).toContainText("Llevas 3");

  await page.getByRole("link", { name: "Ver mi pedido" }).click();
  await expect(line(page, CHIVA)).toHaveCount(1);
  await expect(line(page, CHIVA)).toContainText("$36.000");
});

test("quantities and removals change the line, the count and the total", async ({
  page,
}) => {
  await add(page, "iman-chiva", 2);
  await add(page, "pocillo-con-plato-medellin");
  await openOrder(page);
  await expect(summary(page)).toContainText("Productos (3)");
  await expect(summary(page)).toContainText("$54.000");

  await line(page, CHIVA).getByRole("button", { name: "Agregar uno" }).click();
  await expect(line(page, CHIVA)).toContainText("$36.000");
  await expect(summary(page)).toContainText("Productos (4)");
  await expect(summary(page)).toContainText("$66.000");
  await expect(orderLink(page)).toHaveText("Mi pedido (4)");

  await page.getByRole("button", { name: `Quitar ${CHIVA}` }).focus();
  await page.keyboard.press("Enter");
  await expect(line(page, CHIVA)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(summary(page)).toContainText("$30.000");

  await page.getByRole("button", { name: `Quitar ${POCILLO}` }).click();
  await expect(page.getByText("Tu pedido está vacío")).toBeVisible();
  await expect(orderLink(page)).toHaveText("Mi pedido");
});

test("a quantity stays between 1 and 99", async ({ page }) => {
  await add(page, "iman-chiva");
  await changeSaved(page, { quantity: 99 });
  await openOrder(page);
  const quantity = line(page, CHIVA).locator("output");
  const press = async (name: string) => {
    await line(page, CHIVA).getByRole("button", { name, exact: true }).focus();
    await page.keyboard.press("Enter");
  };
  await press("Agregar uno");
  await expect(quantity).toHaveText("99");
  await openProduct(page, "iman-chiva");
  await page.getByRole("button", { name: "Agregar al pedido" }).click();
  await expect(addedNotice(page)).toContainText(
    "Llevas 99 en tu pedido, el máximo",
  );

  await changeSaved(page, { quantity: 1 });
  await openOrder(page);
  await press("Quitar uno");
  await expect(quantity).toHaveText("1");
});

test("the order is still there after coming back, in every tab", async ({
  page,
  context,
}) => {
  await add(page, "iman-chiva", 2);
  await page.close();
  const back = await context.newPage();
  await openOrder(back);
  await expect(line(back, CHIVA)).toContainText("$24.000");

  const other = await context.newPage();
  await add(other, "iman-chiva");
  await expect(summary(back)).toContainText("Productos (3)");
  // Uno que esta pestaña todavía no conocía.
  await add(other, "pocillo-con-plato-medellin");
  await expect(line(back, POCILLO)).toContainText("$30.000");
  await expect(summary(back)).toContainText("$66.000");
});

test("a browser that does not save still takes the order", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("bloqueado", "SecurityError");
      },
    });
  });
  await add(page, "iman-chiva");
  await page.getByRole("link", { name: "Ver mi pedido" }).click();
  await expect(line(page, CHIVA)).toContainText("$12.000");
  await expect(orderLink(page)).toHaveText("Mi pedido (1)");
});

test("a new price is shown once, with the previous one", async ({ page }) => {
  await add(page, "iman-chiva", 2);
  await changeSaved(page, { price: 10000 });
  await openOrder(page);
  await expect(line(page, CHIVA)).toContainText("Antes costaba $10.000");
  await expect(line(page, CHIVA)).toContainText("$24.000");
  await expect(summary(page)).toContainText("$24.000");

  await openOrder(page);
  await expect(line(page, CHIVA)).toContainText("$24.000");
  await expect(page.getByText("Cambió de precio")).toHaveCount(0);
});

test("what is no longer available does not add up", async ({ page }) => {
  await add(page, "iman-chiva");
  await changeSaved(page, { id: 999999, name: "Imán que ya no está" });
  await add(page, "pocillo-con-plato-medellin");
  await openOrder(page);
  await expect(line(page, "Imán que ya no está")).toContainText(
    "Ya no está en la tienda",
  );
  await expect(summary(page)).toContainText("Productos (1)");
  await expect(summary(page)).toContainText("$30.000");
  await page
    .getByRole("button", { name: "Quitar Imán que ya no está" })
    .click();
  await expect(line(page, "Imán que ya no está")).toHaveCount(0);
});

test("a sold out product cannot be added", async ({ page }) => {
  await openProduct(page, "prueba-agotado");
  await expect(page.getByText("por ahora no lo puedes pedir")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Agregar al pedido" }),
  ).toHaveCount(0);
});

test("without connection the order stays and can be retried", async ({
  page,
}) => {
  await add(page, "iman-chiva", 2);
  await page.route("**/pedido/productos*", (route) => route.abort());
  await openOrder(page);
  await expect(page.getByRole("alert")).toContainText("Revisa tu conexión");
  await expect(line(page, `2 × ${CHIVA}`)).toBeVisible();
  await page.unroute("**/pedido/productos*");
  await page.getByRole("button", { name: "Intentar de nuevo" }).click();
  await expect(summary(page)).toContainText("$24.000");
});

test("trying again without connection keeps the order on the screen", async ({
  page,
}) => {
  await add(page, "iman-chiva", 2);
  await page.route("**/pedido/productos*", (route) => route.abort());
  await openOrder(page);
  await goOffline(page);
  const retry = page.getByRole("button", { name: "Intentar de nuevo" });
  await retry.click();
  await expect(retry).toBeEnabled();
  await expect(line(page, `2 × ${CHIVA}`)).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("Revisa tu conexión");
});

test("a new price is still told after adding in another tab", async ({
  page,
  context,
}) => {
  await add(page, "iman-chiva");
  await changeSaved(page, { price: 10_000 });
  await openOrder(page);
  await expect(line(page, CHIVA)).toContainText("Antes costaba $10.000");
  const other = await context.newPage();
  await add(other, "pocillo-con-plato-medellin");
  await expect(line(page, POCILLO)).toContainText("$30.000");
  await expect(line(page, CHIVA)).toContainText("Antes costaba $10.000");
});

test("a list of products that is not one is refused", async ({ request }) => {
  const response = await request.get("/pedido/productos?ids=uno");
  expect(response.status()).toBe(400);
  const good = await request.get("/pedido/productos?ids=1");
  expect(good.headers()["cache-control"]).toBe("no-store");
  expect(await good.json()).toMatchObject({ whatsapp: "573001234567" });
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`order @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`);
    }

    test("with products", async ({ page }) => {
      await add(page, "iman-chiva", 2);
      await add(page, "pocillo-con-plato-medellin");
      await add(page, "prueba-por-encargo");
      await openOrder(page);
      await expect(line(page, TO_ORDER)).toContainText("Por encargo");
      await expectGoodScreen(page, "pedido");
    });

    test("empty", async ({ page }) => {
      await openOrder(page);
      await expect(page.getByText("Tu pedido está vacío")).toBeVisible();
      await expectGoodScreen(page, "pedido-vacio");
    });

    test("with changes since the last visit", async ({ page }) => {
      await add(page, "prueba-por-encargo");
      await page.route("**/pedido/productos*", async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        await route.fulfill({
          response,
          body: body.replace("made_to_order", "sold_out"),
        });
      });
      await changeSaved(page, { id: 999999, name: "Imán que ya no está" });
      await add(page, "prueba-por-encargo");
      await add(page, "iman-chiva", 2);
      await page.evaluate(() => {
        const key = "saray.pedido.v1";
        const saved = localStorage.getItem(key) ?? "";
        localStorage.setItem(key, saved.replace("12000", "10000"));
      });
      await openOrder(page);
      await expect(line(page, TO_ORDER)).toContainText("Está agotado");
      await expect(line(page, CHIVA)).toContainText("Cambió de precio");
      await expectGoodScreen(page, "pedido-con-cambios");
    });

    test("without connection", async ({ page }) => {
      await add(page, "iman-chiva", 2);
      await page.route("**/pedido/productos*", (route) => route.abort());
      await openOrder(page);
      await expect(page.getByRole("alert")).toBeVisible();
      await expectGoodScreen(page, "pedido-sin-conexion");
    });

    test("trying again", async ({ page }) => {
      await add(page, "iman-chiva", 2);
      await page.route("**/pedido/productos*", (route) => route.abort());
      await openOrder(page);
      await page.unroute("**/pedido/productos*");
      await page.route("**/pedido/productos*", () => undefined);
      await page.getByRole("button", { name: "Intentar de nuevo" }).click();
      await expect(page.getByText("Consultando…")).toBeVisible();
      await expectGoodScreen(page, "pedido-reintentando");
    });

    test("the most of a product", async ({ page }) => {
      await add(page, "pocillo-con-plato-medellin");
      await changeSaved(page, { quantity: 99 });
      await add(page, "pocillo-con-plato-medellin");
      await expect(addedNotice(page)).toContainText("el máximo por producto");
      await expectGoodScreen(page, "detalle-maximo");
    });

    test("loading", async ({ page }) => {
      await add(page, "iman-chiva");
      await page.route("**/pedido/productos*", () => undefined);
      await page.goto("/pedido");
      await waitForHydration(page);
      await expect(page.getByText("Cargando tu pedido")).toBeVisible();
      await expectGoodScreen(page, "pedido-cargando");
    });

    test("added from the product", async ({ page }) => {
      await add(page, "pocillo-con-plato-medellin", 2);
      await expectGoodScreen(page, "detalle-agregado");
    });
  });
}
