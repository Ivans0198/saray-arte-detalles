import { type Page, expect, test } from "@playwright/test";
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

// El contacto es uno solo y lo ven todas las pantallas: estos tests van en
// serie, y cada uno empieza con el de los datos de prueba.
test.describe.configure({ mode: "serial" });

const CHANGES = { tag: "@cambia" };
const SAVED = {
  whatsapp: "+57 300 123 4567",
  instagram: "@tienda.prueba",
  email: "tienda@example.test",
};
const EMPTY = { whatsapp: "", instagram: "", email: "" };
const LABELS = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  email: "Correo",
};
const PROMISE = "Pide fácil por WhatsApp";

type Contact = typeof SAVED;

async function openContact(page: Page): Promise<void> {
  await signIn(page);
  await page.goto("/admin/contacto");
  await waitForHydration(page);
}

const field = (page: Page, name: keyof Contact) =>
  page.getByRole("textbox", { name: LABELS[name] });
const save = (page: Page) =>
  page.getByRole("button", { name: "Guardar" }).click();
const footer = (page: Page) => page.getByRole("contentinfo");
const footerContact = (page: Page) =>
  footer(page).getByRole("list", { name: "Contacto" });

async function fill(page: Page, contact: Partial<Contact>): Promise<void> {
  for (const [name, value] of Object.entries(contact)) {
    await field(page, name as keyof Contact).fill(value);
  }
}

/** Deja un producto que ningún otro test cambia en el pedido de este navegador. */
async function addToOrder(page: Page): Promise<void> {
  await page.goto("/tienda/imanes-guitarra-medellin");
  await waitForHydration(page);
  await page.getByRole("button", { name: "Agregar al pedido" }).click();
  await expect(page.getByRole("link", { name: "Ver mi pedido" })).toBeVisible();
}

/** Deja el contacto así sin pasar por la pantalla. */
async function setContact(page: Page, contact: Contact): Promise<void> {
  await signIn(page);
  const response = await page.request.post("/admin/contacto", {
    form: contact,
  });
  expect(response.status(), "no se guardó el contacto").toBe(200);
}

test("the contact needs a session", async ({ page, request }) => {
  await page.goto("/admin/contacto");
  await expect(page).toHaveURL("/admin/ingresar?volver=%2Fadmin%2Fcontacto");
  const response = await request.post("/admin/contacto", {
    form: { ...SAVED, whatsapp: "+57 311 000 0000" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  await page.goto("/tienda");
  await expect(footer(page)).toContainText(SAVED.whatsapp);
});

test("the footer links to the contact and never to the panel", async ({
  page,
}) => {
  await page.goto("/tienda");
  await expect(
    footer(page).getByRole("link", { name: /WhatsApp/ }),
  ).toHaveAttribute("href", "https://wa.me/573001234567");
  await expect(
    footer(page).getByRole("link", { name: /Instagram/ }),
  ).toHaveAttribute("href", "https://www.instagram.com/tienda.prueba/");
  await expect(
    footer(page).getByRole("link", { name: /Correo/ }),
  ).toHaveAttribute("href", "mailto:tienda@example.test");
  await expect(page.locator('a[href*="admin"]')).toHaveCount(0);
});

test("wrong data is not saved and stays written", async ({ page }) => {
  await openContact(page);
  await fill(page, {
    whatsapp: "300 123",
    instagram: "@otra.tienda",
    email: "sin arroba",
  });
  await save(page);

  await expect(page.getByText("Escribe un celular como")).toBeVisible();
  await expect(page.getByText("Escribe un correo como")).toBeVisible();
  await expect(field(page, "whatsapp")).toBeFocused();
  await expect(field(page, "whatsapp")).toHaveValue("300 123");
  await expect(field(page, "instagram")).toHaveValue("@otra.tienda");
  await expect(field(page, "email")).toHaveValue("sin arroba");
  await page.goto("/tienda");
  await expect(footer(page)).not.toContainText("otra.tienda");
});

test("what was written survives an expired session", async ({ page }) => {
  await openContact(page);
  await fill(page, { whatsapp: "300 123", instagram: "@sin.guardar" });
  await page.context().clearCookies();
  await save(page);
  await expect(page).toHaveURL(/\/admin\/ingresar\?volver=/);

  await signIn(page);
  await page.goto("/admin/contacto");
  await expect(page.getByText("Recuperamos lo que habías")).toBeVisible();
  await expect(field(page, "whatsapp")).toHaveValue("300 123");
  await expect(field(page, "instagram")).toHaveValue("@sin.guardar");
});

test.describe("changing the contact", CHANGES, () => {
  test.afterEach(async ({ page }) => {
    await page.unrouteAll();
    await setContact(page, SAVED);
  });

  test("a new number, account and email are linked in the store", async ({
    page,
  }) => {
    await openContact(page);
    await fill(page, {
      whatsapp: "311 000 0000",
      instagram: "https://www.instagram.com/otra.tienda/",
      email: "otra@example.test",
    });
    await save(page);
    await expect(page.getByText("Guardamos el contacto")).toBeVisible();

    await page.reload();
    await expect(field(page, "whatsapp")).toHaveValue("+57 311 000 0000");
    await expect(field(page, "instagram")).toHaveValue("@otra.tienda");

    await page.goto("/tienda");
    await expect(
      footer(page).getByRole("link", { name: /WhatsApp/ }),
    ).toHaveAttribute("href", "https://wa.me/573110000000");
    await expect(footer(page)).toContainText("@otra.tienda");
    await expect(footer(page)).toContainText("otra@example.test");
  });

  test("a recovered contact is saved without losing the place", async ({
    page,
  }) => {
    await openContact(page);
    await fill(page, { whatsapp: "311 000 0000" });
    await page.context().clearCookies();
    await save(page);
    await expect(page).toHaveURL(/\/admin\/ingresar/);
    await signIn(page);
    await page.goto("/admin/contacto");
    await expect(page.getByText("Recuperamos lo que habías")).toBeVisible();

    await page.getByRole("button", { name: "Guardar" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Guardamos el contacto")).toBeVisible();
    await expect(page.getByRole("button", { name: "Guardar" })).toBeFocused();
    await expect(field(page, "whatsapp")).toHaveValue("+57 311 000 0000");
  });

  test("an erased value leaves the store and the others stay", async ({
    page,
  }) => {
    await openContact(page);
    await fill(page, { instagram: "" });
    await save(page);
    await expect(page.getByText("Guardamos el contacto")).toBeVisible();
    await page.goto("/tienda");
    await expect(footerContact(page).getByRole("link")).toHaveCount(2);
    await expect(footer(page)).not.toContainText("Instagram");
  });

  test("without WhatsApp the panel warns and the store does not offer it", async ({
    page,
  }) => {
    await setContact(page, { ...SAVED, whatsapp: "" });
    await page.goto("/tienda");
    await expect(page.getByText(PROMISE)).toHaveCount(0);
    await expect(page.getByText("¿No encuentras lo que buscas?")).toHaveCount(
      0,
    );

    await page.goto("/admin");
    await page.getByRole("link", { name: "Agregar el WhatsApp" }).click();
    await fill(page, { whatsapp: SAVED.whatsapp });
    await save(page);
    await expect(page.getByText("Guardamos el contacto")).toBeVisible();

    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Falta el WhatsApp")).toHaveCount(0);
    await page.goto("/tienda");
    await expect(page.getByText(PROMISE)).toBeVisible();
  });

  /** Los números a los que se abrió un chat, sin salir a WhatsApp. */
  async function openReadyOrder(page: Page): Promise<string[]> {
    const chats: string[] = [];
    await page.route("https://wa.me/**", async (route) => {
      chats.push(new URL(route.request().url()).pathname);
      await route.fulfill({ status: 204 });
    });
    await addToOrder(page);
    await page.goto("/pedido");
    await page.getByLabel("Nombre").fill("Ana");
    await page.getByLabel("Ciudad").fill("Cali");
    return chats;
  }
  const send = (page: Page) =>
    page.getByRole("button", { name: "Enviar pedido" });

  test("an open order goes to the number that was just saved", async ({
    page,
  }) => {
    const chats = await openReadyOrder(page);
    await setContact(page, { ...SAVED, whatsapp: "311 000 0000" });
    await send(page).click();
    await expect.poll(() => chats).toEqual(["/573110000000"]);
  });

  test("an open order is not sent when the number was just erased", async ({
    page,
  }) => {
    const chats = await openReadyOrder(page);
    await setContact(page, EMPTY);
    await send(page).click();
    await expect(page.getByText("no recibe pedidos")).toBeVisible();
    await expect(send(page)).toHaveCount(0);
    expect(chats).toEqual([]);
  });

  for (const { name, width, height } of VIEWPORTS) {
    test(`an order without WhatsApp @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await setContact(page, { ...SAVED, whatsapp: "" });
      await addToOrder(page);
      await expect(page.getByText("no recibe pedidos")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Pedir ahora" }),
      ).toHaveCount(0);
      await expectNoOverflow(page);
      await expectAccessible(page);
      await page.mouse.move(0, 0);
      // Los demás tests cambian las sugerencias: solo se captura el producto.
      await expect
        .soft(page.locator(".product"))
        .toHaveScreenshot(`detalle-sin-whatsapp-${name}.png`, {
          caret: "hide",
          maxDiffPixels: 20,
        });

      await page.goto("/pedido");
      await expect(page.getByText("no recibe pedidos")).toBeVisible();
      await expect(page.getByLabel("Nombre")).toHaveCount(0);
      await expectGoodScreen(page, `pedido-sin-whatsapp-${name}`);

      // Un solo producto: los demás tests cambian la lista completa.
      await page.goto("/tienda?q=lago");
      await expect(page.getByRole("article")).toHaveCount(1);
      await expect(page.getByText("¿No encuentras lo que buscas?")).toHaveCount(
        0,
      );
      await expectGoodScreen(page, `tienda-sin-whatsapp-${name}`);
    });

    test(`missing WhatsApp and empty contact @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await setContact(page, { ...EMPTY, email: SAVED.email });
      // Una pantalla sin productos: los demás tests los cambian.
      await page.goto("/pedido");
      await expect(page.getByText("Tu pedido está vacío")).toBeVisible();
      await expectGoodScreen(page, `contacto-pie-solo-correo-${name}`);

      await setContact(page, EMPTY);
      await page.goto("/pedido");
      await expect(page.getByText("Tu pedido está vacío")).toBeVisible();
      await expect(footerContact(page)).toHaveCount(0);
      await expectGoodScreen(page, `contacto-pie-vacio-${name}`);

      await page.goto("/admin/contacto");
      await expectGoodScreen(page, `contacto-vacio-${name}`);

      // Los demás tests cambian los productos: solo se captura el aviso.
      await page.goto("/admin");
      const notice = page.getByText("Falta el WhatsApp");
      await expect(notice).toBeVisible();
      await expectNoOverflow(page);
      await expectAccessible(page);
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      await expect
        .soft(page.locator(".contact-missing"))
        .toHaveScreenshot(`contacto-falta-${name}.png`, { maxDiffPixels: 20 });
    });
  }
});

async function expectGoodScreen(page: Page, screen: string): Promise<void> {
  await expectNoOverflow(page);
  await expectAccessible(page);
  await expectScreen(page, screen);
}

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`contact @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    test("saved data", async ({ page }) => {
      await openContact(page);
      await expect(field(page, "whatsapp")).toHaveValue(SAVED.whatsapp);
      await expectGoodScreen(page, `contacto-${name}`);
    });

    test("errors", async ({ page }) => {
      await openContact(page);
      await fill(page, { whatsapp: "300", instagram: "a b", email: "x" });
      await save(page);
      await expect(page.getByText("Escribe un correo como")).toBeVisible();
      await expectGoodScreen(page, `contacto-errores-${name}`);
    });

    test("done", async ({ page }) => {
      await openContact(page);
      // Con los mismos datos: guarda sin cambiar la tienda.
      await save(page);
      await expect(page.getByText("Guardamos el contacto")).toBeVisible();
      await waitForSaved(page);
      await expectGoodScreen(page, `contacto-guardado-${name}`);
    });

    test("saving", async ({ page }) => {
      await openContact(page);
      // Se queda sin respuesta: sigue guardando.
      await page.route("**/*.data*", () => undefined);
      await save(page);
      await expect(
        page.getByRole("button", { name: "Guardando…" }),
      ).toBeDisabled();
      await expectGoodScreen(page, `contacto-guardando-${name}`);
    });

    test("without connection", async ({ page }) => {
      await openContact(page);
      await fill(page, { whatsapp: "311 000 0000" });
      await goOffline(page);
      await save(page);
      await expect(page.getByRole("alert")).toContainText(
        "Puede que no se haya guardado",
      );
      await expect(field(page, "whatsapp")).toHaveValue("311 000 0000");
      await expectGoodScreen(page, `contacto-sin-conexion-${name}`);
    });

    test("recovered after signing in", async ({ page }) => {
      await openContact(page);
      await fill(page, { whatsapp: "300 123" });
      await page.context().clearCookies();
      await save(page);
      await expect(page).toHaveURL(/\/admin\/ingresar/);
      await signIn(page);
      await page.goto("/admin/contacto");
      await expect(page.getByText("Recuperamos lo que habías")).toBeVisible();
      await expectGoodScreen(page, `contacto-recuperado-${name}`);
    });
  });
}
