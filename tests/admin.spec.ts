import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  randomIpHeader,
  signIn,
  waitForHydration,
} from "./support/panel";

const [MOBILE, TABLET] = VIEWPORTS;

async function fillSignIn(page: Page, password: string) {
  await page.setExtraHTTPHeaders(randomIpHeader());
  await page.goto("/admin/ingresar");
  await waitForHydration(page);
  await page.getByLabel("Correo").fill("admin@example.test");
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

function menu(page: Page) {
  return page.getByRole("navigation", { name: "Administración" });
}

test("the panel sends a stranger to sign in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/ingresar/);
});

test("a wrong password says so and stays out", async ({ page }) => {
  await fillSignIn(page, "clave equivocada");
  await expect(page.getByRole("alert")).toContainText("no coinciden");
  await expect(page).toHaveURL(/\/admin\/ingresar/);
});

test("the admin signs in, sees the products and signs out", async ({
  page,
}) => {
  await fillSignIn(page, "clave-solo-de-e2e");
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Imán chiva «Toma pues pa’ vos»" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/admin\/ingresar/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/ingresar/);
});

test("a visible product without photos shows in the panel and not in the store", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin");
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Producto de prueba sin foto" }),
  ).toContainText("Sin foto: no sale en la tienda");

  await page.goto("/tienda");
  await expect(page.getByText("Producto de prueba sin foto")).toHaveCount(0);
});

test("a photo address that does not exist answers 404", async ({ request }) => {
  const response = await request.get("/media/no-existe.jpg");
  expect(response.status()).toBe(404);
  expect(await response.text()).toBe("Esa foto no existe.");
});

test("an uploaded photo is served from its address", async ({ request }) => {
  const response = await request.get("/media/prueba.jpg");
  expect(response.status()).toBe(200);
  expect(response.headers()).toMatchObject({
    "content-type": "image/jpeg",
    "cache-control": "public, max-age=31536000, immutable",
  });
});

test("the menu marks the current page", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin");
  await expect(
    menu(page).getByRole("link", { name: "Productos" }),
  ).toHaveAttribute("aria-current", "page");
});

test("on a phone the menu opens, is walked and closes with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize(MOBILE);
  await signIn(page);
  await page.goto("/admin");
  await waitForHydration(page);
  const toggle = page.getByRole("button", { name: "Menú" });
  await expect(menu(page)).toBeHidden();

  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(
    menu(page).getByRole("link", { name: "Productos" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    menu(page).getByRole("link", { name: "Categorías" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    menu(page).getByRole("link", { name: "Portada y textos" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    menu(page).getByRole("link", { name: "Mensajes" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    menu(page).getByRole("link", { name: "Contacto" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    menu(page).getByRole("link", { name: "Ver la tienda" }),
  ).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("on a phone choosing a page closes the menu", async ({ page }) => {
  await page.setViewportSize(MOBILE);
  await signIn(page);
  await page.goto("/admin");
  await waitForHydration(page);
  await page.getByRole("button", { name: "Menú" }).click();
  await menu(page).getByRole("link", { name: "Productos" }).click();
  await expect(menu(page)).toBeHidden();
});

for (const { name, width, height } of VIEWPORTS) {
  test(`the product list looks right @ ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signIn(page);
    await page.goto("/admin");
    await expectNoOverflow(page);
    await expectAccessible(page);
    await expectScreen(page, `productos-${name}`);
  });
}

for (const { name, width, height } of [MOBILE, TABLET]) {
  test(`the open menu looks right @ ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signIn(page);
    await page.goto("/admin");
    await waitForHydration(page);
    await page.getByRole("button", { name: "Menú" }).click();
    await expect(menu(page)).toBeVisible();
    await expectAccessible(page);
    await expectScreen(page, `menu-${name}`);
  });
}
