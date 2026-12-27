import { type Locator, type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  randomIpHeader,
  waitForHydration,
} from "./support/panel";
import { createPng } from "./support/photo-file";

// El recorrido de specs/2-administrar-catalogo/quickstart.md, en el celular.
const [{ width, height }] = VIEWPORTS;
const ACTIVATION = `/admin/activar/${"f".repeat(64)}`;
const PASSWORD = "doce-letras!";
const KEYRING = "Llavero del recorrido";
const MAGNET = "Imán Guatapé del recorrido";
const RED = [215, 38, 30] as const;
const BLUE = [30, 80, 200] as const;

test.use({ viewport: { width, height } });

function photo(name: string, color: readonly [number, number, number]) {
  const buffer = createPng([60, 40], color);
  return { name, mimeType: "image/png", buffer };
}

const row = (page: Page, name: string) =>
  page.getByRole("listitem").filter({ hasText: name });
const photos = (page: Page) =>
  page.getByRole("list", { name: "Fotos" }).getByRole("listitem");
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

/** Cada pantalla del recorrido cabe en el celular y se puede usar. */
async function expectGoodPage(page: Page): Promise<void> {
  await expectNoOverflow(page);
  await expectAccessible(page);
}

async function openInMenu(page: Page, name: string): Promise<void> {
  await press(page, "Menú");
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

async function openKeyring(page: Page): Promise<void> {
  await page.getByRole("link", { name: `Editar ${KEYRING}` }).click();
  await expect(
    page.getByRole("heading", { name: "Editar producto" }),
  ).toBeVisible();
}

async function fillNew(
  page: Page,
  { name, price }: { name: string; price: string },
): Promise<void> {
  await page.getByRole("link", { name: "Nuevo producto" }).click();
  await page.getByRole("textbox", { name: "Nombre" }).fill(name);
  await page.getByLabel("Lugar").selectOption("Guatapé");
  await page.getByLabel("Categoría").selectOption("Imanes");
  await page.getByLabel("Precio (COP)").fill(price);
}

/** El color del centro de una foto: rojo, verde y azul. */
function centerColor(image: Locator): Promise<number[]> {
  return image.evaluate(async (element: HTMLImageElement) => {
    await element.decode();
    const context = document.createElement("canvas").getContext("2d");
    context?.drawImage(element, 0, 0, 1, 1);
    return Array.from(context?.getImageData(0, 0, 1, 1).data ?? []).slice(0, 3);
  });
}

/** Lo que ve un cliente, en otra pestaña. */
async function openStore(page: Page): Promise<Page> {
  const store = await page.context().newPage();
  await store.setViewportSize({ width, height });
  await store.goto("/tienda");
  await expectNoOverflow(store);
  return store;
}

test(
  "the whole catalogue is managed from a phone",
  { tag: "@cambia" },
  async ({ page }) => {
    test.slow();

    await test.step("1. the account is activated once", async () => {
      await page.setExtraHTTPHeaders(randomIpHeader());
      await page.goto(ACTIVATION);
      await expectGoodPage(page);
      await page.getByLabel("Contraseña nueva").fill(PASSWORD);
      await page.getByLabel("Repite la contraseña").fill(PASSWORD);
      await press(page, "Guardar y entrar");
      await expect(
        page.getByRole("heading", { name: "Productos" }),
      ).toBeVisible();
      const again = await page.request.get(ACTIVATION);
      expect(again.status()).toBe(410);
      await expectGoodPage(page);
    });

    await test.step("2. a product is created, and a wrong discount refused", async () => {
      await waitForHydration(page);
      await fillNew(page, { name: KEYRING, price: "10.000" });
      const discount = page.getByLabel("Precio con descuento");
      await discount.fill("10.000");
      await press(page, "Guardar");
      await expect(discount).toBeFocused();
      await expect(discount).toHaveAttribute("aria-invalid", "true");
      await expectGoodPage(page);

      await discount.fill("8.000");
      await press(page, "Guardar");
      await expect(row(page, KEYRING)).toContainText("Oculto");
    });

    await test.step("3. a product is found and hidden", async () => {
      await fillNew(page, { name: MAGNET, price: "18.000" });
      await page.getByLabel("Subir foto").setInputFiles(photo("iman.png", RED));
      await expect(photos(page)).toHaveCount(1);
      await press(page, "Guardar");
      const toggle = page.getByRole("checkbox", { name: `tienda: ${MAGNET}` });
      await toggle.click();
      await expect(row(page, MAGNET)).toContainText("Visible");

      await page.getByLabel("Buscar producto").fill("iman guatape del");
      await expect(page.locator(".admin-name")).toHaveText([MAGNET]);
      const store = await openStore(page);
      await expect(store.getByText(MAGNET)).toBeVisible();

      await toggle.click();
      await expect(row(page, MAGNET)).toContainText("Oculto");
      await store.reload();
      await expect(store.getByText(MAGNET)).toHaveCount(0);
      await store.close();
      await expectGoodPage(page);

      await page.getByRole("link", { name: "Quitar los filtros" }).click();
    });

    await test.step("4. it gets two photos and shows in the store", async () => {
      await openKeyring(page);
      await page
        .getByLabel("Subir foto")
        .setInputFiles([photo("roja.png", RED), photo("azul.png", BLUE)]);
      await expect(photos(page)).toHaveCount(2);
      await photos(page)
        .nth(1)
        .getByRole("button", { name: /^Mover antes/ })
        .click();
      await expectGoodPage(page);
      await press(page, "Guardar cambios");
      await page.getByRole("checkbox", { name: `tienda: ${KEYRING}` }).click();
      await expect(row(page, KEYRING)).toContainText("Visible");

      const store = await openStore(page);
      const card = store.getByRole("listitem").filter({ hasText: KEYRING });
      // La azul, que se subió de segunda y pasó a ser la principal.
      const [red = 255, , blue = 0] = await centerColor(card.locator("img"));
      expect(blue).toBeGreaterThan(red);
      await expect(card.locator("s")).toContainText("$10.000");
      await expect(card).toContainText("$8.000");
      await store.close();
    });

    await test.step("5. it goes to a new category", async () => {
      await openInMenu(page, "Categorías");
      await page.getByLabel("Nueva categoría").fill("Llaveros del recorrido");
      await press(page, "Agregar");
      await expect(page.getByText("Se agregó")).toBeVisible();
      await press(page, "Eliminar Imanes");
      await expect(page.getByRole("dialog")).toContainText(/los \d+ productos/);
      await expectGoodPage(page);
      await press(page, "Cerrar");

      await openInMenu(page, "Productos");
      await openKeyring(page);
      await page.getByLabel("Categoría").selectOption("Llaveros del recorrido");
      await press(page, "Guardar cambios");
      await expect(row(page, KEYRING)).toContainText("Llaveros del recorrido");
    });

    await test.step("6. it is deleted", async () => {
      await openKeyring(page);
      await press(page, "Eliminar producto");
      await expectGoodPage(page);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Eliminar", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: "Productos" }),
      ).toBeVisible();
      await expect(row(page, KEYRING)).toHaveCount(0);
      const store = await openStore(page);
      await expect(store.getByText(KEYRING)).toHaveCount(0);
    });
  },
);
