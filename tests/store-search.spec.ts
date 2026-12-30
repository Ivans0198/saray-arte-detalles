import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  waitForHydration,
} from "./support/panel";

// Los 12 del catálogo de ejemplo y los dos de tests/support/datos-e2e.sql.
const FIRST_PAGE = "Mostrando 1 a 12 de 14 productos";
const PHONE = { width: 375, height: 812 };

const status = (page: Page) =>
  page.locator(".store-status").getByRole("status");
const cards = (page: Page) =>
  page.locator(".product-grid").getByRole("article");
const names = (page: Page) => cards(page).getByRole("heading");
const search = (page: Page) => page.getByRole("searchbox", { name: "Buscar" });
const category = (page: Page, name: string) =>
  page.getByRole("checkbox", { name, exact: true });
const place = (page: Page, name: string) =>
  page.getByRole("radio", { name, exact: true });
const sort = (page: Page) => page.getByLabel("Ordenar por");

async function openStore(page: Page, query = ""): Promise<void> {
  await page.goto(`/tienda${query}`);
  await waitForHydration(page);
}

test("a search without accents finds names, categories and places", async ({
  page,
}) => {
  await openStore(page);
  await search(page).fill("guatape");
  await search(page).press("Enter");
  await expect(status(page)).toHaveText("Mostrando 3 productos");
  await expect(page).toHaveURL("/tienda?q=guatape");
});

test("two categories and a place are crossed and counted", async ({ page }) => {
  await openStore(page);
  await category(page, "Imanes").check();
  await expect(status(page)).toHaveText("Mostrando 4 productos");
  await category(page, "Tazas y pocillos").check();
  await expect(status(page)).toHaveText("Mostrando 9 productos");
  await place(page, "Comuna 13").check();
  await expect(status(page)).toHaveText("Mostrando 2 productos");
  await expect(names(page)).toContainText(["Pocillo", "Vasito"]);
});

test("the lowest price first uses what the customer pays", async ({ page }) => {
  await openStore(page, "?q=guatape");
  await sort(page).selectOption("Menor precio");
  await expect(page).toHaveURL("/tienda?q=guatape&orden=menor-precio");
  // El imán cuesta 18.000, con descuento a 15.000.
  await expect(names(page)).toHaveText([
    "Imán Guatapé lago y Peñol",
    "Imanes guitarra de Guatapé",
    "Producto de prueba por encargo",
  ]);
});

test("the second page keeps the search, the categories and the order", async ({
  page,
}) => {
  // Las cuatro categorías suman los 14 productos.
  const query =
    "q=a&categoria=1&categoria=2&categoria=3&categoria=4&orden=mayor-precio";
  await openStore(page, `?${query}`);
  await expect(status(page)).toHaveText(FIRST_PAGE);
  await page.getByRole("link", { name: "Página 2" }).click();
  await expect(status(page)).toHaveText("Mostrando 13 a 14 de 14 productos");
  await expect(cards(page)).toHaveCount(2);
  await expect(page).toHaveURL(`/tienda?${query}&pagina=2`);
  await expect(search(page)).toHaveValue("a");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(4);
  await expect(sort(page)).toHaveValue("mayor-precio");
  await expect(page.getByRole("link", { name: "Página 2" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("a new filter goes back to the first page", async ({ page }) => {
  await openStore(page, "?pagina=2");
  await sort(page).selectOption("Más nuevos");
  await expect(status(page)).toHaveText(FIRST_PAGE);
  await expect(page).toHaveURL("/tienda?orden=nuevos");
});

test("a search without results offers the whole store", async ({ page }) => {
  await openStore(page);
  await category(page, "Platos").check();
  await search(page).fill("bolso");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(status(page)).toHaveText("Ningún producto");
  await page.getByRole("link", { name: "Ver todos los productos" }).click();
  await expect(status(page)).toHaveText(FIRST_PAGE);
  await expect(search(page)).toHaveValue("");
  await expect(category(page, "Platos")).not.toBeChecked();
});

test("coming back from a product keeps the list", async ({ page }) => {
  await openStore(page);
  await place(page, "Guatapé").check();
  await sort(page).selectOption("Mayor precio");
  // El orden que sale de los dos: la dirección cambia antes que la lista.
  const list = [
    "Producto de prueba por encargo",
    "Imanes guitarra de Guatapé",
    "Imán Guatapé lago y Peñol",
  ];
  await expect(names(page)).toHaveText(list);
  await names(page).first().getByRole("link").click();
  await expect(page).toHaveURL(/\/tienda\/prueba-por-encargo$/);

  await page.goBack();
  await expect(names(page)).toHaveText(list);
  await expect(place(page, "Guatapé")).toBeChecked();
  await expect(sort(page)).toHaveValue("mayor-precio");
});

test("a shared address opens the same list", async ({ page }) => {
  await openStore(page, "?q=con+plato&categoria=3&lugar=Medell%C3%ADn");
  await expect(status(page)).toHaveText("Mostrando 3 productos");
  await expect(search(page)).toHaveValue("con plato");
  await expect(category(page, "Tazas y pocillos")).toBeChecked();
  await expect(place(page, "Medellín")).toBeChecked();
});

test("an address with nonsense shows the store", async ({ page }) => {
  await openStore(page, "?categoria=999&lugar=Marte&orden=azar&pagina=-3");
  await expect(status(page)).toHaveText(FIRST_PAGE);
});

test("a page that is gone shows the last one", async ({ page }) => {
  await openStore(page, "?pagina=99");
  await expect(status(page)).toHaveText("Mostrando 13 a 14 de 14 productos");
});

test("only filters with products are offered", async ({ page }) => {
  await openStore(page);
  await expect(page.getByRole("checkbox")).toHaveCount(4);
  await expect(
    category(page, "Recuerdos y detalles para toda la casa"),
  ).toHaveCount(0);
});

test("typing does not search until it is asked for", async ({ page }) => {
  await openStore(page);
  await search(page).fill("taza");
  // Cambiar otro filtro aplica también lo escrito.
  await expect(page).toHaveURL("/tienda");
  await place(page, "Medellín").check();
  await expect(page).toHaveURL("/tienda?q=taza&lugar=Medell%C3%ADn");
});

test("the filters work with the keyboard and keep the focus", async ({
  page,
}) => {
  await openStore(page);
  await category(page, "Imanes").focus();
  await page.keyboard.press("Space");
  await expect(status(page)).toHaveText("Mostrando 4 productos");
  await expect(category(page, "Imanes")).toBeFocused();
  await place(page, "Todos").focus();
  await page.keyboard.press("ArrowDown");
  await expect(place(page, "Medellín")).toBeChecked();
  await expect(status(page)).toHaveText("Mostrando 3 productos");
});

test("custom requests open WhatsApp with a message", async ({ page }) => {
  await openStore(page);
  await expect(
    page.getByRole("link", { name: "Preguntar por WhatsApp" }),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\/573001234567\?text=.+encargo/);
});

test.describe("on a phone", () => {
  test.use({ viewport: PHONE });

  test("the products come before the filters, which open with a button", async ({
    page,
  }) => {
    await openStore(page);
    await expect(search(page)).toBeHidden();
    await expect(cards(page).first()).toBeInViewport();
    await page.getByText("Buscar y filtrar").focus();
    await page.keyboard.press("Enter");
    await place(page, "Guatapé").check();
    await expect(status(page)).toHaveText("Mostrando 3 productos");
    await expect(search(page)).toBeVisible();
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: PHONE });

  test("the search, the filters and the order still work", async ({ page }) => {
    await page.goto("/tienda");
    await page.getByText("Buscar y filtrar").click();
    await search(page).fill("con plato");
    await place(page, "Medellín").check();
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(status(page)).toHaveText("Mostrando 3 productos");

    await sort(page).selectOption("Menor precio");
    await page.getByRole("button", { name: "Ordenar" }).click();
    await expect(names(page).first()).toContainText("Tacita");
    await expect(status(page)).toHaveText("Mostrando 3 productos");
    await expectScreen(page, "tienda-sin-javascript-mobile");
  });
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`store search @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    for (const { state, query } of [
      { state: "pagina-2", query: "?pagina=2" },
      { state: "filtrada", query: "?categoria=1&lugar=Guatap%C3%A9" },
      { state: "sin-resultados", query: "?q=bolso" },
    ]) {
      test(`the store looks right: ${state}`, async ({ page }) => {
        await openStore(page, query);
        await expectScreen(page, `tienda-${state}-${name}`);
        await expectNoOverflow(page);
        await expectAccessible(page);
      });
    }

    test("the list dims while the next one arrives", async ({ page }) => {
      await openStore(page, "?q=lago");
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route("**/tienda.data*", async (route) => {
        await held;
        await route.continue();
      });
      await sort(page).selectOption("Menor precio");
      await expect(page.locator(".store-results")).toHaveAttribute(
        "aria-busy",
        "true",
      );
      await expectScreen(page, `tienda-cargando-${name}`);
      release();
      await expect(page.locator(".store-results")).toHaveAttribute(
        "aria-busy",
        "false",
      );
    });
  });
}

test.describe("keyboard order on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("the custom request comes after the products", async ({ page }) => {
    await openStore(page, "?q=lago");
    await sort(page).focus();
    await page.keyboard.press("Tab");
    await expect(cards(page).getByRole("link")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(cards(page).getByRole("button")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Preguntar por WhatsApp" }),
    ).toBeFocused();
  });
});

test.describe("open filters @ mobile", () => {
  test.use({ viewport: PHONE });

  test("the open filters look right", async ({ page }) => {
    await openStore(page, "?categoria=1&lugar=Guatap%C3%A9");
    await page.getByText("Buscar y filtrar").click();
    await expectScreen(page, "tienda-filtros-mobile");
    await expectNoOverflow(page);
    await expectAccessible(page);
  });
});
