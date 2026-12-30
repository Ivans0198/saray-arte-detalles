import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  waitForHydration,
} from "./support/panel";

const MAGNET = "Imán Guatapé lago y Peñol";
/** Un producto disponible, uno por encargo y uno agotado. */
const MIXED = "/tienda?q=de&categoria=2&categoria=4";

const card = (page: Page, name: string) =>
  page.getByRole("article").filter({ hasText: name });
const addButton = (page: Page, name: string) =>
  page.getByRole("button", { name: `Agregar ${name} al pedido`, exact: true });
const notice = (page: Page) => page.locator(".added-notice");
const orderLink = (page: Page) =>
  page.getByRole("banner").getByRole("link", { name: /Mi pedido/ });

async function openStore(page: Page, path = "/tienda?q=lago"): Promise<void> {
  await page.goto(path);
  await waitForHydration(page);
}

/** Cambia la cantidad del único producto guardado, como en otra pestaña. */
async function setSavedQuantity(page: Page, quantity: number): Promise<void> {
  await page.evaluate((units) => {
    const key = "saray.pedido.v1";
    const [line] = JSON.parse(localStorage.getItem(key) ?? "[]") as object[];
    localStorage.setItem(key, JSON.stringify([{ ...line, quantity: units }]));
  }, quantity);
}

test("adding from the card sums one unit and stays on the same list", async ({
  page,
}) => {
  await openStore(page, "/tienda?q=guatape&orden=menor-precio");
  await addButton(page, MAGNET).click();
  await expect(notice(page)).toContainText(`Agregaste ${MAGNET}.`);
  await expect(notice(page)).toContainText("Llevas 1 en tu pedido.");
  // La lista es más larga que la pantalla: el aviso no puede quedar al final.
  await expect(notice(page)).toBeInViewport({ ratio: 1 });
  await expect(orderLink(page)).toContainText("(1)");
  await expect(page).toHaveURL("/tienda?q=guatape&orden=menor-precio");
  await expect(addButton(page, MAGNET)).toBeFocused();
});

test("adding twice sums two units of the same product", async ({ page }) => {
  await openStore(page);
  await addButton(page, MAGNET).click();
  await addButton(page, MAGNET).click();
  await expect(notice(page)).toContainText("Llevas 2 en tu pedido.");
  await notice(page).getByRole("link", { name: "Ver mi pedido" }).click();
  await expect(page).toHaveURL("/pedido");
  await expect(orderLink(page)).toContainText("(2)");
});

test("the card adds the price the customer pays", async ({ page }) => {
  await openStore(page);
  await addButton(page, MAGNET).click();
  const saved = await page.evaluate(() =>
    localStorage.getItem("saray.pedido.v1"),
  );
  expect(JSON.parse(saved ?? "")).toMatchObject([
    { name: MAGNET, quantity: 1, price: 15000 },
  ]);
});

test("a screen reader hears the notice without moving", async ({ page }) => {
  await openStore(page);
  // La región ya está antes de agregar: si naciera con el texto, no se oiría.
  await expect(notice(page)).toHaveRole("status");
  await expect(notice(page)).toBeEmpty();
  await addButton(page, MAGNET).focus();
  await page.keyboard.press("Enter");
  await expect(notice(page)).not.toBeEmpty();
  await expect(addButton(page, MAGNET)).toBeFocused();
});

test("at the most of a product it does not claim to have added one", async ({
  page,
}) => {
  await openStore(page);
  await addButton(page, MAGNET).click();
  await setSavedQuantity(page, 99);
  await addButton(page, MAGNET).click();
  await expect(notice(page)).toContainText(
    `Ya llevas 99 de ${MAGNET}, el máximo por producto.`,
  );
  await expect(orderLink(page)).toContainText("(99)");
});

test("a made-to-order product can be added", async ({ page }) => {
  await openStore(page, "/tienda?q=encargo");
  await addButton(page, "Producto de prueba por encargo").click();
  await expect(notice(page)).toContainText("Llevas 1 en tu pedido.");
});

test("a sold out product says so and cannot be added", async ({ page }) => {
  await openStore(page, "/tienda?q=agotado");
  await expect(card(page, "agotado")).toContainText("Agotado");
  await expect(card(page, "agotado").getByRole("button")).toHaveCount(0);
});

test("the rest of the card still opens the product", async ({ page }) => {
  await openStore(page);
  // Sobre la foto, que queda debajo del enlace.
  await card(page, MAGNET).click({ position: { x: 60, y: 60 } });
  await expect(page).toHaveURL(/\/tienda\/.+/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(MAGNET);
});

for (const { name, ...viewport } of VIEWPORTS) {
  test.describe(`cards at ${name}`, () => {
    test.use({ viewport });

    test("a product just added looks right", async ({ page }) => {
      await openStore(page, MIXED);
      await page
        .getByRole("button", { name: /^Agregar .* al pedido$/ })
        .first()
        .click();
      await expect(notice(page)).toContainText("Llevas 1 en tu pedido.");
      await page.mouse.move(0, 0);
      await expectAccessible(page);
      await expectNoOverflow(page);
      await expectScreen(page, `tienda-agregado-${name}`);
    });

    test("the most of a product looks right", async ({ page }) => {
      await openStore(page);
      await addButton(page, MAGNET).click();
      await setSavedQuantity(page, 99);
      await addButton(page, MAGNET).click();
      await expect(notice(page)).toContainText("el máximo por producto");
      await page.mouse.move(0, 0);
      await expectAccessible(page);
      await expectNoOverflow(page);
      await expectScreen(page, `tienda-maximo-${name}`);
    });
  });
}
