import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  randomIpHeader,
  signIn,
  waitForHydration,
} from "./support/panel";

// El recorrido de specs/36-portada-y-tienda/quickstart.md, en el celular. El
// cliente y la administradora usan navegadores distintos.
const [{ width, height }] = VIEWPORTS;
const WEEKLY = "Imanes guitarra de Medellín (juego de 4)";
const OTHER = "Pocillo con plato «Un detallito de Medellín»";
const TITLE = "Recuerdos para llevar a casa";
const PANEL_LINKS = 'a[href*="/admin"]';

test.use({ viewport: { width, height } });

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const box = (page: Page, name: RegExp) => page.getByRole("checkbox", { name });
const weeklyCard = (page: Page) =>
  page.getByRole("link", { name: /Pieza de la semana/ });
const adminMenu = (page: Page) => page.locator(".admin-toggle");

/** Cada pantalla cabe en el celular, se puede usar y no lleva al panel. */
async function expectGoodPage(shop: Page): Promise<void> {
  await expectNoOverflow(shop);
  await expectAccessible(shop);
  await expect(shop.locator(PANEL_LINKS)).toHaveCount(0);
}

async function openShop(shop: Page, path: string): Promise<void> {
  await shop.goto(path);
  await waitForHydration(shop);
}

async function openInPanel(admin: Page, name: string): Promise<void> {
  await admin.goto("/admin");
  await admin.getByRole("link", { name: `Editar ${name}` }).click();
  await expect(
    admin.getByRole("heading", { name: "Editar producto" }),
  ).toBeVisible();
  await waitForHydration(admin);
}

async function setWeekly(admin: Page, name: string): Promise<void> {
  await openInPanel(admin, name);
  await box(admin, /Pieza de la semana/).check();
  await press(admin, "Guardar cambios");
  await expect(admin.getByRole("heading", { name: "Productos" })).toBeVisible();
}

async function saveTexts(
  admin: Page,
  title: string,
  shipping: string,
): Promise<void> {
  await admin.goto("/admin/textos");
  await waitForHydration(admin);
  await admin.getByRole("textbox", { name: "Título", exact: true }).fill(title);
  await admin
    .getByRole("textbox", { name: "Texto de envíos y cambios (opcional)" })
    .fill(shipping);
  await press(admin, "Guardar");
  await expect(admin.getByText("Guardamos los textos.")).toBeVisible();
}

async function deleteMessages(admin: Page): Promise<void> {
  await admin.goto("/admin/mensajes");
  for (const link of await admin.locator(".message-list a").all()) {
    const path = (await link.getAttribute("href")) ?? "";
    await admin.request.post(path, { form: { intent: "delete" } });
  }
}

test("coming from the home does not change the titles of the order", async ({
  page,
}) => {
  const title = page.getByRole("heading", { name: "Resumen" });
  const height = () =>
    title.evaluate((node) => getComputedStyle(node).lineHeight);
  await openShop(page, "/tienda/iman-chiva");
  await press(page, "Agregar al pedido");
  await openShop(page, "/pedido");
  const direct = await height();
  await openShop(page, "/");
  await page.getByRole("link", { name: "Mi pedido (1)" }).click();
  await expect(title).toBeVisible();
  expect(await height()).toBe(direct);
});

test.describe("everything at once", () => {
  // Todo queda como estaba, aunque el recorrido falle.
  test.afterEach(async ({ page }) => {
    await setWeekly(page, WEEKLY);
    await saveTexts(page, "Artesanías colombianas y recuerdos bonitos", "");
    await deleteMessages(page);
  });

  test(
    "the store is found, browsed and managed from a phone",
    { tag: "@cambia" },
    async ({ page: admin, browser, baseURL }) => {
      test.slow();
      await signIn(admin);
      const customer = await browser.newContext({
        baseURL,
        viewport: { width, height },
        extraHTTPHeaders: randomIpHeader(),
      });
      const shop = await customer.newPage();

      await test.step("1. a search survives opening a product", async () => {
        const cards = shop.getByRole("article");
        await openShop(shop, "/tienda");
        await shop.getByText("Buscar y filtrar").click();
        await shop.getByRole("searchbox", { name: "Buscar" }).fill("guatape");
        await press(shop, "Buscar");
        await expect(shop).toHaveURL(/q=guatape/);
        await box(shop, /^Imanes$/).check();
        await expect(shop).toHaveURL(/categoria=/);
        await shop.getByLabel("Ordenar por").selectOption("Menor precio");
        await expect(shop).toHaveURL(/orden=menor-precio/);
        await expect(cards).toHaveCount(1);
        await expect(cards).toContainText("Guatapé");
        await expectGoodPage(shop);
        await cards.getByRole("link").click();
        await expect(shop).toHaveURL(/\/tienda\/iman-guatape-lago$/);
        await expectGoodPage(shop);
        await shop.goBack();
        await expect(cards).toHaveCount(1);
        await expect(shop).toHaveURL(/q=guatape/);
      });

      await test.step("2. a card adds one to the order", async () => {
        await shop.getByRole("button", { name: /^Agregar/ }).click();
        await expect(
          shop.getByRole("link", { name: "Mi pedido (1)" }),
        ).toBeVisible();
      });

      await test.step("3. the home leads to a category and to its parts", async () => {
        await openShop(shop, "/");
        await expectGoodPage(shop);
        await shop
          .getByRole("region", { name: "Explora por categoría" })
          .getByRole("link", { name: "Platos" })
          .click();
        await expect(shop).toHaveURL(/\/tienda\?categoria=\d+$/);
        await waitForHydration(shop);
        await shop.getByText("Buscar y filtrar").click();
        await expect(box(shop, /^Platos$/)).toBeChecked();
        const cards = shop.getByRole("article");
        await expect(cards.first()).toBeVisible();
        await expect(cards).toHaveCount(
          await cards.filter({ hasText: "Platos" }).count(),
        );

        await openShop(shop, "/pedido");
        await expectGoodPage(shop);
        await shop.getByLabel("Menú").click();
        await shop
          .getByRole("navigation", { name: "Principal" })
          .getByRole("link", { name: "Nosotros" })
          .click();
        await expect(shop.locator("#nosotros")).toBeInViewport();
      });

      await test.step("4. the highlights are chosen in the panel", async () => {
        await setWeekly(admin, OTHER);
        await openShop(shop, "/");
        await expect(weeklyCard(shop)).toContainText(OTHER);

        await openInPanel(admin, OTHER);
        await box(admin, /Los más pedidos/).check();
        await press(admin, "Guardar cambios");
        // Los cuatro nombres: tres separados por comas y el último con «y».
        await expect(
          admin.getByText(
            /^Ya hay cuatro: [^,]+, [^,]+, [^,]+ y [^,]+\. Quita/,
          ),
        ).toBeVisible();
        await expectNoOverflow(admin);
      });

      await test.step("5. the texts are changed in the panel", async () => {
        await saveTexts(admin, TITLE, "Enviamos a toda Colombia.");
        await expectNoOverflow(admin);
        await openShop(shop, "/");
        await expect(shop.getByRole("heading", { level: 1 })).toHaveText(TITLE);
        await shop.getByRole("link", { name: "Envíos y cambios" }).click();
        await expect(shop.getByText("Enviamos a toda Colombia.")).toBeVisible();
        await expectGoodPage(shop);
      });

      await test.step("6. a message is sent, read, answered and deleted", async () => {
        await openShop(shop, "/");
        await shop.getByRole("textbox", { name: "Nombre" }).fill("Ana Ríos");
        await shop
          .getByRole("textbox", { name: "Correo o WhatsApp" })
          .fill("300 123 4567");
        await shop
          .getByRole("textbox", { name: "Mensaje" })
          .fill("¿Hacen tazas con nombre?");
        await shop.getByRole("checkbox", { name: /^Autorizo/ }).check();
        await press(shop, "Enviar mensaje");
        await expect(shop.getByText("Recibimos tu mensaje")).toBeVisible();
        await expectGoodPage(shop);

        await admin.goto("/admin");
        await waitForHydration(admin);
        await expect(adminMenu(admin)).toHaveAccessibleName("Menú 1 sin leer");
        await adminMenu(admin).click();
        await expectNoOverflow(admin);
        await admin.getByRole("link", { name: /^Mensajes/ }).click();
        await expect(
          admin.getByRole("link", { name: /Ana Ríos/ }),
        ).toBeVisible();
        await expectNoOverflow(admin);
        await admin.getByRole("link", { name: /Ana Ríos/ }).click();
        await expect(
          admin.getByRole("link", { name: "Responder por WhatsApp" }),
        ).toHaveAttribute("href", /^https:\/\/wa\.me\/573001234567/);
        await expect(adminMenu(admin)).toHaveAccessibleName("Menú");
        await expectNoOverflow(admin);
        await press(admin, "Eliminar mensaje");
        await press(admin, "Eliminar");
        await expect(admin.getByText("Todavía no hay mensajes")).toBeVisible();
      });
      await customer.close();
    },
  );
});
