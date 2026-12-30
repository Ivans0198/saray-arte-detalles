import { type Page, expect, test } from "@playwright/test";
import type { StoreTexts } from "../app/lib/store-text-rules";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  goOffline,
  signIn,
  waitForHydration,
  waitForSaved,
} from "./support/panel";

// Los textos son unos solos y los ve toda la tienda: estos tests van en serie,
// y cada uno los deja como estaban.
test.describe.configure({ mode: "serial" });

const CHANGES = { tag: "@cambia" };
const LABELS: Record<keyof StoreTexts, string> = {
  welcomeTitle: "Título",
  welcomeTagline: "Frase corta",
  welcomeBody: "Texto de la bienvenida",
  aboutTitle: "Título de «Nosotros»",
  aboutBody: "Historia",
  aboutClosing: "Frase final",
  shippingBody: "Texto de envíos y cambios (opcional)",
};
const NAMES = Object.keys(LABELS) as (keyof StoreTexts)[];
const TITLE = "Artesanías colombianas y recuerdos bonitos";
const SHIPPING =
  "Enviamos a toda Colombia.\nTarda de 3 a 5 días.\n\nPuedes cambiar tu detalle durante los primeros 5 días.";

const field = (page: Page, name: keyof StoreTexts) =>
  page.getByRole("textbox", { name: LABELS[name], exact: true });
const saveButton = (page: Page) =>
  page.getByRole("button", { name: "Guardar" });
const shippingLink = (page: Page) =>
  page.getByRole("contentinfo").getByRole("link", { name: "Envíos y cambios" });

async function openTexts(page: Page): Promise<void> {
  await signIn(page);
  await page.goto("/admin/textos");
  await waitForHydration(page);
}

async function readTexts(page: Page): Promise<StoreTexts> {
  await openTexts(page);
  const entries: [string, string][] = [];
  for (const name of NAMES) {
    entries.push([name, await field(page, name).inputValue()]);
  }
  return Object.fromEntries(entries) as unknown as StoreTexts;
}

async function setTexts(page: Page, texts: StoreTexts): Promise<void> {
  await signIn(page);
  const response = await page.request.post("/admin/textos", {
    form: { ...texts },
  });
  expect(response.status(), "no se guardaron los textos").toBe(200);
}

async function expectGoodScreen(page: Page, name: string): Promise<void> {
  await expectNoOverflow(page);
  await expectAccessible(page);
  await expectScreen(page, name);
}

test("the texts need a session", async ({ page, request }) => {
  await page.goto("/admin/textos");
  await expect(page).toHaveURL("/admin/ingresar?volver=%2Fadmin%2Ftextos");
  const response = await request.post("/admin/textos", {
    form: { welcomeTitle: "Intruso" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
});

test("without a shipping text there is no page and no link", async ({
  page,
}) => {
  await page.goto("/tienda");
  await expect(shippingLink(page)).toHaveCount(0);
  const response = await page.goto("/envios-y-cambios");
  expect(response?.status()).toBe(404);
});

test("an empty text is not saved, and the others stay written", async ({
  page,
}) => {
  await openTexts(page);
  await field(page, "welcomeTitle").fill("  ");
  await field(page, "aboutClosing").fill("Otra frase final");
  await saveButton(page).click();
  await expect(page.getByText("Escribe este texto.")).toHaveCount(1);
  await expect(field(page, "welcomeTitle")).toBeFocused();
  await expect(field(page, "aboutClosing")).toHaveValue("Otra frase final");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
  await expect(page.getByText("Otra frase final")).toHaveCount(0);
});

test("what was written survives an expired session", async ({ page }) => {
  await openTexts(page);
  await field(page, "welcomeTitle").fill("Sin guardar todavía");
  await page.context().clearCookies();
  await saveButton(page).click();
  await expect(page).toHaveURL(/\/admin\/ingresar\?volver=/);
  await signIn(page);
  await page.goto("/admin/textos");
  await expect(page.getByText("Recuperamos lo que habías")).toBeVisible();
  await expect(field(page, "welcomeTitle")).toHaveValue("Sin guardar todavía");
});

test.describe("changing the texts", CHANGES, () => {
  let original: StoreTexts;
  test.beforeEach(async ({ page }) => {
    original = await readTexts(page);
  });
  test.afterEach(async ({ page }) => {
    await page.context().setOffline(false);
    await setTexts(page, original);
  });

  test("a new text is shown the same way, never as code", async ({ page }) => {
    await field(page, "welcomeTitle").fill("Detalles <b>de Medellín</b>");
    await field(page, "welcomeBody").fill("Uno\nDos\n\nOtro párrafo");
    await field(page, "aboutClosing").fill("Hecho a mano,\ncon cariño.");
    await saveButton(page).click();
    await expect(page.getByText("Guardamos los textos.")).toBeVisible();
    await expect(saveButton(page)).toBeFocused();

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Detalles <b>de Medellín</b>",
    );
    const paragraphs = page.locator(".hero .paragraphs p");
    await expect(paragraphs).toHaveCount(2);
    expect(await paragraphs.first().innerText()).toBe("Uno\nDos");
    expect(await page.locator(".about-closing").innerText()).toBe(
      "Hecho a mano,\ncon cariño.",
    );
  });

  test("a shipping text has its page, and erasing it removes the link", async ({
    page,
  }) => {
    await field(page, "shippingBody").fill(SHIPPING);
    await saveButton(page).click();
    await expect(page.getByText("Guardamos los textos.")).toBeVisible();
    await page.goto("/tienda");
    await shippingLink(page).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Envíos y cambios",
    );
    await expect(page.getByText("durante los primeros 5 días")).toBeVisible();

    await setTexts(page, { ...original, shippingBody: "" });
    await page.goto("/tienda");
    await expect(shippingLink(page)).toHaveCount(0);
  });

  for (const { name, width, height } of VIEWPORTS) {
    test(`shipping page and longer texts @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await setTexts(page, {
        ...original,
        welcomeTitle: `Recuerdos ${"muy bonitos ".repeat(4)}de Medellín`,
        welcomeBody: "Primera línea\nSegunda línea\n\nOtro párrafo",
        shippingBody: SHIPPING,
      });
      await page.goto("/envios-y-cambios");
      await expect(shippingLink(page)).toBeVisible();
      await expectGoodScreen(page, `envios-${name}`);

      await page.goto("/");
      await expect(page.getByText("Segunda línea")).toBeVisible();
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `textos-portada-${name}`, { fullPage: false });
    });
  }
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`texts @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    test("saved texts", async ({ page }) => {
      await openTexts(page);
      await expect(field(page, "welcomeTitle")).toHaveValue(TITLE);
      await expectGoodScreen(page, `textos-${name}`);
    });

    test("errors", async ({ page }) => {
      await openTexts(page);
      await field(page, "welcomeTitle").fill("");
      await field(page, "aboutBody").fill("");
      await saveButton(page).click();
      await expect(page.getByText("Escribe este texto.")).toHaveCount(2);
      await expectGoodScreen(page, `textos-errores-${name}`);
    });

    test("done", async ({ page }) => {
      await openTexts(page);
      // Con los mismos textos: guarda sin cambiar la tienda.
      await saveButton(page).click();
      await expect(page.getByText("Guardamos los textos.")).toBeInViewport({
        ratio: 1,
      });
      await waitForSaved(page);
      await expectGoodScreen(page, `textos-guardado-${name}`);
    });

    test("saving", async ({ page }) => {
      await openTexts(page);
      // Se queda sin respuesta: sigue guardando.
      await page.route("**/*.data*", () => undefined);
      await saveButton(page).click();
      await expect(
        page.getByRole("button", { name: "Guardando…" }),
      ).toBeDisabled();
      await expectGoodScreen(page, `textos-guardando-${name}`);
    });

    test("without connection", async ({ page }) => {
      await openTexts(page);
      await field(page, "welcomeTitle").fill("Sin conexión");
      await goOffline(page);
      await saveButton(page).click();
      await expect(page.getByRole("alert")).toContainText(
        "Puede que no se haya guardado",
      );
      await expect(page.getByRole("alert")).toBeInViewport({ ratio: 1 });
      await expect(saveButton(page)).toBeInViewport({ ratio: 1 });
      await expect(field(page, "welcomeTitle")).toHaveValue("Sin conexión");
      await expectGoodScreen(page, `textos-sin-conexion-${name}`);
    });

    test("recovered after signing in", async ({ page }) => {
      await openTexts(page);
      await field(page, "welcomeTitle").fill("Sin guardar todavía");
      await page.context().clearCookies();
      await saveButton(page).click();
      await expect(page).toHaveURL(/\/admin\/ingresar/);
      await signIn(page);
      await page.goto("/admin/textos");
      await expect(page.getByText("Recuperamos lo que habías")).toBeVisible();
      await expectGoodScreen(page, `textos-recuperado-${name}`);
    });
  });
}
