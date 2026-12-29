import { type Browser, type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  randomIpHeader,
  signIn,
  waitForHydration,
  waitForSaved,
} from "./support/panel";

// Las cuentas y los enlaces los crea scripts/datos-e2e.mjs. Cada test que
// cambia una cuenta usa la suya, para correr en paralelo.
const linkFor = (letter: string) => `/admin/activar/${letter.repeat(64)}`;
const LINKS = {
  activate: linkFor("a"),
  recover: linkFor("b"),
  view: linkFor("c"),
  expired: linkFor("d"),
  withoutJs: linkFor("e"),
};
const E2E_PASSWORD = "clave-solo-de-e2e";
const NEW_PASSWORD = "una clave nueva de e2e";
const LOGIN_ATTEMPTS = 5;
const MINUTE_MS = 60_000;
const LIMIT_TEST_MS = 20_000;

async function openLink(page: Page, link: string) {
  await page.setExtraHTTPHeaders(randomIpHeader());
  await page.goto(link);
  await waitForHydration(page);
}

async function choosePassword(
  page: Page,
  password: string,
  repeated = password,
) {
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(password);
  await page.getByLabel("Repite la contraseña").fill(repeated);
}

/** Dos contraseñas distintas: si el límite fallara, no se cambiaría la cuenta. */
async function chooseMismatched(page: Page) {
  await choosePassword(page, NEW_PASSWORD);
  await page
    .getByLabel("Repite la contraseña")
    .fill(NEW_PASSWORD.replace(/.$/, "x"));
}

/** Gasta los intentos de una IP y devuelve su encabezado, para seguir con ella. */
async function useUpAttempts(page: Page, path: string) {
  // El límite se cuenta por minuto: cerca del cambio, empezaría de nuevo.
  const untilNextMinute = MINUTE_MS - (Date.now() % MINUTE_MS);
  if (untilNextMinute < LIMIT_TEST_MS) {
    test.slow();
    await page.waitForTimeout(untilNextMinute);
  }
  const headers = randomIpHeader();
  for (let attempt = 1; attempt <= LOGIN_ATTEMPTS; attempt += 1) {
    const response = await page.request.post(path, {
      form: { password: "corta", repeated: "corta" },
      headers,
    });
    expect(response.status()).toBe(400);
  }
  return headers;
}

async function openAccount(browser: Browser, email: string) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, { email });
  await page.goto("/admin/cuenta");
  await waitForHydration(page);
  return page;
}

test("a new admin activates the account, and the link works only once", async ({
  page,
}) => {
  await openLink(page, LINKS.activate);
  await expect(page.getByText("activar@example.test")).toBeVisible();
  await choosePassword(page, NEW_PASSWORD);
  await page.getByRole("button", { name: "Guardar y entrar" }).click();
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();

  const response = await page.goto(LINKS.activate);
  expect(response?.status()).toBe(410);
  await expect(
    page.getByRole("heading", { name: "Este enlace ya no sirve" }),
  ).toBeVisible();
});

test.describe("before the page finishes loading", () => {
  test.use({ javaScriptEnabled: false });

  test("the activation form already works", async ({ page }) => {
    await page.setExtraHTTPHeaders(randomIpHeader());
    await page.goto(LINKS.withoutJs);
    await choosePassword(page, NEW_PASSWORD);
    await page.getByRole("button", { name: "Guardar y entrar" }).click();
    await expect(
      page.getByRole("heading", { name: "Productos" }),
    ).toBeVisible();
  });
});

test("recovering an account closes the sessions that were open", async ({
  page,
  browser,
}) => {
  const other = await openAccount(browser, "recuperar@example.test");
  await openLink(page, LINKS.recover);
  await choosePassword(page, NEW_PASSWORD);
  await page.getByRole("button", { name: "Guardar y entrar" }).click();
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();

  await other.goto("/admin");
  await expect(other).toHaveURL(/\/admin\/ingresar/);
});

test("changing the password keeps this session and closes the others", async ({
  browser,
}) => {
  const page = await openAccount(browser, "cambiar@example.test");
  const other = await openAccount(browser, "cambiar@example.test");
  await page.getByLabel("Contraseña actual").fill(E2E_PASSWORD);
  await choosePassword(page, NEW_PASSWORD);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByRole("status")).toContainText("Contraseña cambiada");
  await expect(page.getByLabel("Contraseña actual")).toHaveValue("");

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
  await other.goto("/admin");
  await expect(other).toHaveURL(/\/admin\/ingresar/);
});

test("leaving the account page does not say it is saving", async ({
  browser,
}) => {
  const page = await openAccount(browser, "admin@example.test");
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/admin\.data/, async (route) => {
    await held;
    await route.continue();
  });
  await page.getByRole("link", { name: "Productos" }).click();
  await expect(
    page.getByRole("button", { name: "Cambiar contraseña" }),
  ).toBeEnabled();
  release();
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
});

test("the account page needs a session", async ({ page }) => {
  await page.goto("/admin/cuenta");
  await expect(page).toHaveURL("/admin/ingresar?volver=%2Fadmin%2Fcuenta");
});

test("signing in returns to the page that asked for it", async ({ page }) => {
  await openLink(page, "/admin/ingresar?volver=%2Fadmin%2Fcuenta");
  await page.getByLabel("Correo").fill("admin@example.test");
  await page.getByLabel("Contraseña").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL("/admin/cuenta");
});

test("signing in never leaves the panel", async ({ request }) => {
  const response = await request.post(
    "/admin/ingresar?volver=https%3A%2F%2Fexample.test%2Fadmin",
    {
      form: { email: "admin@example.test", password: E2E_PASSWORD },
      headers: randomIpHeader(),
      maxRedirects: 0,
    },
  );
  expect(response.headers().location).toBe("/admin");
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`);
    }

    test("the activation page looks right", async ({ page }) => {
      await openLink(page, LINKS.view);
      await expectGoodScreen(page, "activar");
    });

    test("a short password says why", async ({ page }) => {
      await openLink(page, LINKS.view);
      await choosePassword(page, "corta", "otra");
      await page.getByRole("button", { name: "Guardar y entrar" }).click();
      const password = page.getByLabel("Contraseña nueva", { exact: true });
      await expect(password).toHaveAccessibleDescription(
        "Usa 12 caracteres o más.",
      );
      await expect(password).toBeFocused();
      await expectGoodScreen(page, "activar-error");
    });

    test("too many attempts with a link are stopped", async ({ page }) => {
      const headers = await useUpAttempts(page, LINKS.view);
      await page.setExtraHTTPHeaders(headers);
      await page.goto(LINKS.view);
      await waitForHydration(page);
      await chooseMismatched(page);
      await page.getByRole("button", { name: "Guardar y entrar" }).click();
      await expect(page.getByRole("alert")).toContainText(
        "Demasiados intentos",
      );
      await expectGoodScreen(page, "activar-limite");
    });

    test("too many attempts to change the password are stopped", async ({
      page,
    }) => {
      await signIn(page);
      const headers = await useUpAttempts(page, "/admin/cuenta");
      await page.setExtraHTTPHeaders(headers);
      await page.goto("/admin/cuenta");
      await waitForHydration(page);
      await page.getByLabel("Contraseña actual").fill(E2E_PASSWORD);
      await chooseMismatched(page);
      await page.getByRole("button", { name: "Cambiar contraseña" }).click();
      await expect(page.getByRole("alert")).toContainText(
        "Demasiados intentos",
      );
      await expectGoodScreen(page, "cuenta-limite");
    });

    test("an expired link says to ask for another", async ({ page }) => {
      const response = await page.goto(LINKS.expired);
      expect(response?.status()).toBe(410);
      await expect(page.getByText("Pide uno nuevo")).toBeVisible();
      await expectGoodScreen(page, "activar-vencido");
    });

    test("the account page looks right", async ({ page }) => {
      await signIn(page);
      await page.goto("/admin/cuenta");
      await expectGoodScreen(page, "cuenta");
    });

    test("a wrong current password says so", async ({ page }) => {
      await signIn(page);
      await page.setExtraHTTPHeaders(randomIpHeader());
      await page.goto("/admin/cuenta");
      await waitForHydration(page);
      await page.getByLabel("Contraseña actual").fill("no es la actual");
      await choosePassword(page, NEW_PASSWORD);
      await page.getByRole("button", { name: "Cambiar contraseña" }).click();
      await expect(
        page.getByLabel("Contraseña actual"),
      ).toHaveAccessibleDescription("Esa no es tu contraseña actual.");
      await expectGoodScreen(page, "cuenta-error");
    });

    test("a changed password is confirmed", async ({ browser }) => {
      const page = await openAccount(browser, `aviso-${name}@example.test`);
      await page.setViewportSize({ width, height });
      await page.getByLabel("Contraseña actual").fill(E2E_PASSWORD);
      await choosePassword(page, NEW_PASSWORD);
      await page.getByRole("button", { name: "Cambiar contraseña" }).click();
      await expect(page.getByRole("status")).toBeVisible();
      await waitForSaved(page);
      await expectGoodScreen(page, "cuenta-lista");
    });
  });
}
