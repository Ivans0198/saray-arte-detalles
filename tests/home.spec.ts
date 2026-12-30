import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  signIn,
  waitForHydration,
} from "./support/panel";

// Lo que ve la portada es de todos: los tests que lo cambian van en serie.
test.describe.configure({ mode: "serial" });

const CHANGES = { tag: "@cambia" };
const PHONE = { width: 375, height: 812 };
const WEEKLY = "Imanes guitarra de Medellín (juego de 4)";
const TOP = [
  WEEKLY,
  "Imán chiva «Toma pues pa’ vos»",
  "Pocillo «Con cariño de Comuna 13»",
  "Taza con plato «Con cariño de Medellín»",
];
const CONTACT = {
  whatsapp: "+57 300 123 4567",
  instagram: "@tienda.prueba",
  email: "tienda@example.test",
};

const heading = (page: Page, name: string) =>
  page.getByRole("main").getByRole("heading", { name });
const weeklyCard = (page: Page) =>
  page.getByRole("link", { name: /Pieza de la semana/ });
const topCards = (page: Page) =>
  page.getByRole("region", { name: "Los más pedidos" }).getByRole("article");
const menuButton = (page: Page) => page.getByLabel("Menú");
const menuLink = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name });

async function openHome(page: Page): Promise<void> {
  await page.goto("/");
  await waitForHydration(page);
}

interface Published {
  id: string;
  name: string;
}

/** Los productos que la tienda muestra ahora, según el panel. */
async function listPublished(page: Page): Promise<Published[]> {
  await signIn(page);
  await page.goto("/admin");
  return page.locator(".visibility form").evaluateAll((forms) =>
    forms.flatMap((form) => {
      const button = form.querySelector("button");
      if (button?.textContent !== "Visible") return [];
      const id = form.querySelector<HTMLInputElement>("[name=id]")?.value;
      return [
        {
          id: id ?? "",
          name: button.ariaLabel?.replace("Mostrar en la tienda: ", "") ?? "",
        },
      ];
    }),
  );
}

async function setVisible(
  page: Page,
  products: Published[],
  isVisible: boolean,
): Promise<void> {
  for (const { id, name } of products) {
    const response = await page.request.post("/admin?index", {
      form: { id, visible: isVisible ? "1" : "0" },
    });
    expect(response.status(), name).toBe(200);
  }
}

async function setContact(page: Page, contact: typeof CONTACT): Promise<void> {
  await signIn(page);
  const response = await page.request.post("/admin/contacto", {
    form: contact,
  });
  expect(response.status(), "no se guardó el contacto").toBe(200);
}

async function expectGoodScreen(page: Page, name: string): Promise<void> {
  await expectNoOverflow(page);
  await expectAccessible(page);
  await expectScreen(page, name);
}

test("the home shows every section in the order of the design", async ({
  page,
}) => {
  await openHome(page);
  await expect(
    page.getByRole("main").getByRole("heading", { level: 2 }),
  ).toHaveText([
    "Explora por categoría",
    "Los más pedidos",
    "Comprar es así de fácil",
    "Detrás de cada detalle hay una historia de Antioquia",
    "Hablemos",
  ]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Artesanías colombianas y recuerdos bonitos",
  );
  await expect(page.getByText("Envíos nacionales")).toBeVisible();
  await expect(topCards(page).getByRole("heading")).toHaveText(TOP);
  await expect(page.locator('a[href*="admin"]')).toHaveCount(0);
});

test("a category opens the store already filtered", async ({ page }) => {
  await openHome(page);
  await page
    .getByRole("region", { name: "Explora por categoría" })
    .getByRole("link", { name: "Platos" })
    .click();
  await expect(page).toHaveURL(/\/tienda\?categoria=\d+$/);
  await expect(page.getByRole("checkbox", { name: "Platos" })).toBeChecked();
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(1);
});

test("the piece of the week opens its product", async ({ page }) => {
  await openHome(page);
  await expect(weeklyCard(page)).toContainText("$45.000");
  await weeklyCard(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(WEEKLY);
});

test("a top product can be added without leaving the home", async ({
  page,
}) => {
  await openHome(page);
  await page.getByRole("button", { name: `Agregar ${TOP[1]} al` }).click();
  await expect(page.locator(".added-notice")).toContainText("Llevas 1");
  await expect(page).toHaveURL("/");
});

for (const [name, id] of [
  ["Nosotros", "nosotros"],
  ["Contacto", "contacto"],
] as const) {
  test(`«${name}» reaches its part of the home from another screen`, async ({
    page,
  }) => {
    await page.goto("/tienda");
    await waitForHydration(page);
    await menuLink(page, name).click();
    await expect(page).toHaveURL(`/#${id}`);
    await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 0.3 });
  });
}

test.describe("menu on a phone", () => {
  test.use({ viewport: PHONE });

  test("the keyboard opens it, closes it and follows a link", async ({
    page,
  }) => {
    await openHome(page);
    await expect(menuLink(page, "Contacto")).toBeHidden();
    await menuButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(menuLink(page, "Contacto")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menuLink(page, "Inicio")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menuLink(page, "Contacto")).toBeHidden();
    await expect(menuButton(page)).toBeFocused();

    await page.keyboard.press("Enter");
    await menuLink(page, "Contacto").press("Enter");
    await expect(page).toHaveURL("/#contacto");
    await expect(heading(page, "Hablemos")).toBeInViewport();
    await expect(menuLink(page, "Contacto")).toBeHidden();
  });

  test("the open menu looks right", async ({ page }) => {
    await openHome(page);
    await menuButton(page).click();
    await expect(menuLink(page, "Contacto")).toBeVisible();
    await expectAccessible(page);
    await expectScreen(page, "home-menu-mobile", { fullPage: false });
  });

  test("the order counter fits next to the logo", async ({ page }) => {
    await page.addInitScript(() => {
      const line = { id: 1, name: "Imanes", quantity: 99, price: 45000 };
      localStorage.setItem(
        "saray.pedido.v1",
        JSON.stringify([line, { ...line, id: 2 }]),
      );
    });
    await openHome(page);
    await expect(
      page.getByRole("link", { name: "Mi pedido (198)" }),
    ).toBeVisible();
    await expectNoOverflow(page);
    await expectScreen(page, "home-contador-mobile", { fullPage: false });
  });
});

test.describe("what the home leaves out", CHANGES, () => {
  let hidden: Published[] = [];
  test.afterEach(async ({ page }) => {
    await setVisible(page, hidden, true);
    hidden = [];
  });

  async function hide(page: Page, products: Published[]): Promise<void> {
    hidden = products;
    await setVisible(page, products, false);
  }

  test("a hidden highlight leaves no gap", async ({ page }) => {
    const published = await listPublished(page);
    await hide(
      page,
      published.filter(({ name }) => name === WEEKLY),
    );
    await openHome(page);
    await expect(topCards(page).getByRole("heading")).toHaveText(TOP.slice(1));
    await expect(weeklyCard(page)).toHaveCount(0);
    await expect(
      page.getByAltText("Imanes en forma de guitarra de Medellín"),
    ).toBeVisible();
  });

  for (const { name, width, height } of VIEWPORTS) {
    test(`without highlights @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const published = await listPublished(page);
      await hide(
        page,
        published.filter((product) => TOP.includes(product.name)),
      );
      await openHome(page);
      await expect(heading(page, "Los más pedidos")).toHaveCount(0);
      await expect(heading(page, "Explora por categoría")).toBeVisible();
      await expectGoodScreen(page, `home-sin-destacados-${name}`);
    });

    test(`without products @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await hide(page, await listPublished(page));
      await openHome(page);
      await expect(heading(page, "Explora por categoría")).toHaveCount(0);
      await expectGoodScreen(page, `home-sin-categorias-${name}`);
    });
  }
});

test.describe("home without contact", CHANGES, () => {
  test.afterEach(({ page }) => setContact(page, CONTACT));

  for (const { name, width, height } of VIEWPORTS) {
    test(`it does not offer the chat @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await setContact(page, { ...CONTACT, whatsapp: "" });
      await openHome(page);
      await expect(heading(page, "Comprar es así de fácil")).toHaveCount(0);
      await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
      await expect(heading(page, "Hablemos")).toBeVisible();
      await expectGoodScreen(page, `home-sin-whatsapp-${name}`);
    });

    test(`the form is the only way to write @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await setContact(page, { whatsapp: "", instagram: "", email: "" });
      await openHome(page);
      await expect(heading(page, "Hablemos")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Enviar mensaje" }),
      ).toBeVisible();
      await expect(page.locator("#contacto .contact-channels a")).toHaveCount(
        0,
      );
      await expectGoodScreen(page, `home-sin-contacto-${name}`);
    });
  }
});
