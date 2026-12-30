import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectDialogScreen,
  expectNoOverflow,
  expectScreen,
  goOffline,
  randomIpHeader,
  signIn,
  waitForHydration,
} from "./support/panel";

// Los mensajes son de toda la tienda: estos tests van en serie, y cada uno
// empieza y termina sin ninguno.
test.describe.configure({ mode: "serial" });

const CHANGES = { tag: "@cambia" };
const MESSAGE = {
  name: "Ana Ríos",
  reply: "300 123 4567",
  topic: "custom",
  body: "Quiero una taza con el nombre de mi mamá.\n¿Cuánto se demora?",
  consent: "1",
};

const section = (page: Page) => page.locator("#contacto");
const field = (page: Page, name: string) =>
  section(page).getByRole("textbox", { name, exact: true });
const consent = (page: Page) => section(page).getByRole("checkbox");
const sendButton = (page: Page) =>
  section(page).getByRole("button", { name: "Enviar mensaje" });
const received = (page: Page) =>
  section(page).getByText("Recibimos tu mensaje");
const menuEntry = (page: Page) =>
  page
    .getByRole("navigation", { name: "Administración" })
    .getByRole("link", { name: /^Mensajes/ });

async function openForm(page: Page): Promise<void> {
  await page.setExtraHTTPHeaders(randomIpHeader());
  await page.goto("/");
  await waitForHydration(page);
}

async function fill(page: Page, reply = MESSAGE.reply): Promise<void> {
  await field(page, "Nombre").fill(MESSAGE.name);
  await field(page, "Correo o WhatsApp").fill(reply);
  await section(page)
    .getByLabel("¿Sobre qué nos escribes?")
    .selectOption(MESSAGE.topic);
  await field(page, "Mensaje").fill(MESSAGE.body);
  await consent(page).check();
}

/** Un mensaje, sin pasar por la pantalla. */
async function post(
  page: Page,
  changes: Partial<typeof MESSAGE> = {},
  headers = randomIpHeader(),
): Promise<number> {
  const response = await page.request.post("/?index", {
    form: { ...MESSAGE, ...changes },
    headers,
  });
  return response.status();
}

/**
 * Envía los que caben en un minuto. El límite cuenta por minuto de reloj: si
 * cambia antes del siguiente envío, ese pasa. Cerca del final espera el nuevo.
 */
async function reachLimit(
  page: Page,
  headers: ReturnType<typeof randomIpHeader>,
): Promise<void> {
  const left = 60_000 - (Date.now() % 60_000);
  if (left < 15_000) {
    test.slow();
    await page.waitForTimeout(left + 500);
  }
  for (let sent = 1; sent <= 5; sent += 1) {
    expect(await post(page, {}, headers)).toBe(200);
  }
}

async function openList(page: Page): Promise<void> {
  await signIn(page);
  await page.goto("/admin/mensajes");
  await waitForHydration(page);
}

async function openMessage(page: Page, name: string): Promise<void> {
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

async function deleteAll(page: Page): Promise<void> {
  await signIn(page);
  // En cada vuelta borra una página entera.
  for (let isEmpty = false; !isEmpty;) {
    await page.goto("/admin/mensajes");
    const paths = await page
      .locator(".message-list a")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    for (const path of paths) {
      await page.request.post(path ?? "", { form: { intent: "delete" } });
    }
    isEmpty = paths.length === 0;
  }
}

/** Las capturas no llevan la hora real. */
async function freezeDates(page: Page): Promise<void> {
  await page.locator("main time").evaluateAll((times) => {
    for (const time of times) {
      time.textContent = "30 de diciembre de 2026, 10:00 a. m.";
    }
  });
}

/** Solo esta parte: el resto de la portada lo cambian otros tests. */
async function expectSection(page: Page, name: string): Promise<void> {
  await expectNoOverflow(page);
  await expectAccessible(page);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await expect.soft(section(page)).toHaveScreenshot(`${name}.png`, {
    animations: "disabled",
    caret: "hide",
    maxDiffPixels: 20,
  });
}

test("the messages need a session", async ({ page, request }) => {
  for (const path of ["/admin/mensajes", "/admin/mensajes/1"]) {
    await page.goto(path);
    await expect(page).toHaveURL(
      `/admin/ingresar?volver=${encodeURIComponent(path)}`,
    );
  }
  const response = await request.post("/admin/mensajes/1", {
    form: { intent: "delete" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
});

test("a message that does not exist says so", async ({ page }) => {
  await signIn(page);
  const response = await page.goto("/admin/mensajes/999999");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Este mensaje ya no existe")).toBeVisible();
});

for (const { name, width, height } of VIEWPORTS) {
  test(`a message that does not exist looks right @ ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await signIn(page);
    await page.goto("/admin/mensajes/999999");
    await expect(
      page.getByRole("link", { name: "Volver a los mensajes" }),
    ).toHaveAttribute("href", "/admin/mensajes");
    await expectNoOverflow(page);
    await expectAccessible(page);
    await expectScreen(page, `mensaje-no-existe-${name}`);
  });
}

test("wrong data is not sent and stays written", async ({ page }) => {
  await openForm(page);
  await field(page, "Correo o WhatsApp").fill("300 123");
  await field(page, "Mensaje").fill("Una pregunta");
  await sendButton(page).click();
  await expect(section(page).getByText("Escribe tu nombre.")).toBeVisible();
  await expect(section(page).getByText("Escribe un correo, o")).toBeVisible();
  await expect(section(page).getByText("Marca la casilla")).toBeVisible();
  await expect(field(page, "Nombre")).toBeFocused();
  await expect(field(page, "Correo o WhatsApp")).toHaveValue("300 123");
  await expect(field(page, "Mensaje")).toHaveValue("Una pregunta");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the errors keep what was written", async ({ page }) => {
    await page.setExtraHTTPHeaders(randomIpHeader());
    await page.goto("/");
    await field(page, "Mensaje").fill("Una pregunta");
    await sendButton(page).click();
    await expect(section(page).getByText("Escribe tu nombre.")).toBeVisible();
    await expect(field(page, "Mensaje")).toHaveValue("Una pregunta");
    await expect(section(page)).toBeInViewport();
  });
});

test.describe("sending messages", CHANGES, () => {
  test.beforeEach(({ page }) => deleteAll(page));
  test.afterEach(async ({ page }) => {
    await page.context().setOffline(false);
    await deleteAll(page);
  });

  test("a message arrives unread, is opened, answered and deleted", async ({
    page,
  }) => {
    await openForm(page);
    await fill(page);
    await sendButton(page).click();
    await expect(received(page)).toBeVisible();

    await page.goto("/admin");
    await expect(menuEntry(page)).toHaveAccessibleName("Mensajes 1 sin leer");
    await menuEntry(page).click();
    await expect(page.getByText("Sin leer", { exact: true })).toBeVisible();
    await openMessage(page, MESSAGE.name);
    await expect(menuEntry(page)).toHaveAccessibleName("Mensajes");
    await expect(page.locator(".message-body")).toHaveText(MESSAGE.body);
    await expect(
      page.getByRole("link", { name: "Responder por WhatsApp" }),
    ).toHaveAttribute("href", /^https:\/\/wa\.me\/573001234567\?text=/);

    const path = new URL(page.url()).pathname;
    await page.getByRole("button", { name: "Eliminar mensaje" }).click();
    await page.getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(page.getByText("Todavía no hay mensajes")).toBeVisible();
    expect((await page.goto(path))?.status()).toBe(404);
  });

  test("an email is answered by email, and code is shown as text", async ({
    page,
  }) => {
    const body = "<script>alert(1)</script> https://example.test";
    expect(await post(page, { reply: "ana@example.test", body })).toBe(200);
    await openList(page);
    await openMessage(page, MESSAGE.name);
    await expect(page.locator(".message-body")).toHaveText(body);
    await expect(page.locator(".message-body *")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Responder por correo" }),
    ).toHaveAttribute("href", /^mailto:ana@example\.test\?subject=/);
  });

  test("asking for a message without opening it does not read it", async ({
    page,
  }) => {
    await post(page);
    await openList(page);
    const link = page.getByRole("link", { name: new RegExp(MESSAGE.name) });
    const path = (await link.getAttribute("href")) ?? "";
    expect((await page.request.get(path)).status()).toBe(200);
    await page.reload();
    await expect(page.getByText("Sin leer", { exact: true })).toBeVisible();
  });

  test("a made-up form id is not kept", async ({ page }) => {
    const form = { ...MESSAGE, submissionId: "inventado" };
    for (let sent = 1; sent <= 2; sent += 1) {
      const headers = randomIpHeader();
      const response = await page.request.post("/?index", { form, headers });
      expect(response.status()).toBe(200);
    }
    await openList(page);
    // Con el mismo identificador habría uno solo.
    await expect(page.locator(".message-list li")).toHaveCount(2);
  });

  test("a double tap sends one message", async ({ page }) => {
    await openForm(page);
    await fill(page);
    await sendButton(page).dblclick();
    await expect(received(page)).toBeVisible();
    await openList(page);
    await expect(page.locator(".message-list li")).toHaveCount(1);
  });

  test("another message can be written after the first", async ({ page }) => {
    await openForm(page);
    await fill(page);
    await sendButton(page).click();
    await page.getByRole("button", { name: "Escribir otro mensaje" }).click();
    await expect(field(page, "Mensaje")).toHaveValue("");
    await fill(page, "ana@example.test");
    await sendButton(page).click();
    await expect(received(page)).toBeVisible();
    await openList(page);
    await expect(page.locator(".message-list li")).toHaveCount(2);
  });

  test("too many in a row are not saved, and nothing is lost", async ({
    page,
  }) => {
    const headers = randomIpHeader();
    await reachLimit(page, headers);
    await openForm(page);
    await page.setExtraHTTPHeaders(headers);
    await fill(page);
    await sendButton(page).click();
    await expect(section(page).getByRole("alert")).toContainText(
      "Espera un minuto",
    );
    await expect(
      section(page).getByRole("link", { name: /También puedes escribirnos/ }),
    ).toHaveAttribute("href", /^https:\/\/wa\.me\//);
    await expect(field(page, "Mensaje")).toHaveValue(MESSAGE.body);
    await openList(page);
    await expect(page.locator(".message-list li")).toHaveCount(5);
  });

  test("without connection it says so, and can be sent again", async ({
    page,
  }) => {
    await openForm(page);
    await fill(page);
    await goOffline(page);
    await sendButton(page).click();
    await expect(section(page).getByRole("alert")).toContainText(
      "Tu mensaje no llegó",
    );
    await expect(field(page, "Mensaje")).toHaveValue(MESSAGE.body);
    await page.context().setOffline(false);
    await sendButton(page).click();
    await expect(received(page)).toBeVisible();
  });

  for (const { name, width, height } of VIEWPORTS) {
    test(`messages in the panel @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openList(page);
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expect(
        page.getByRole("link", { name: "Ver el formulario en la tienda" }),
      ).toHaveAttribute("href", "/#contacto");
      await expectScreen(page, `mensajes-vacios-${name}`);

      await post(page, {
        name: "Luz Marina Hernández de la Ossa",
        reply:
          "luz.marina.hernandez.de.la.ossa@recuerdos-y-regalos.example.test",
        topic: "wholesale",
        body: "Buscamos cien imanes para regalar a los asistentes de un congreso en Medellín. ".repeat(
          4,
        ),
      });
      await openList(page);
      await openMessage(page, "Luz Marina");
      await expect(page.locator(".admin-unread")).toHaveCount(0);
      await freezeDates(page);
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `mensaje-correo-${name}`);
      await post(page);
      await openList(page);
      await expect(page.locator(".message-list li")).toHaveCount(2);
      await expect(page.getByText("Sin leer", { exact: true })).toHaveCount(1);
      await freezeDates(page);
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `mensajes-lista-${name}`);

      await openMessage(page, MESSAGE.name);
      await expect(page.locator(".admin-unread")).toHaveCount(0);
      await freezeDates(page);
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `mensaje-abierto-${name}`);
      await page.getByRole("button", { name: "Eliminar mensaje" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectAccessible(page);
      await expectDialogScreen(page, `mensaje-eliminar-${name}`);

      await goOffline(page);
      await page.getByRole("button", { name: "Eliminar", exact: true }).click();
      await expect(page.getByRole("alert")).toContainText(
        "Puede que el mensaje siga aquí",
      );
      await expectAccessible(page);
      await expectScreen(page, `mensaje-no-eliminado-${name}`);
    });

    test(`more messages than fit in a page @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (let sent = 1; sent <= 21; sent += 1) {
        expect(await post(page, { name: `Persona ${sent}` })).toBe(200);
      }
      await openList(page);
      await expect(page.locator(".message-list li")).toHaveCount(20);
      await page.getByRole("link", { name: "Página 2" }).click();
      await expect(page).toHaveURL("/admin/mensajes?pagina=2");
      await expect(page.locator(".message-list li")).toHaveCount(1);
      await expect(page.locator(".message-name")).toHaveText("Persona 1");
      await freezeDates(page);
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `mensajes-pagina-2-${name}`);
      await page.getByRole("link", { name: "Página 1" }).click();
      await expect(page).toHaveURL("/admin/mensajes");
    });

    test(`the form after sending @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openForm(page);
      await fill(page);
      await sendButton(page).click();
      await expect(received(page)).toBeVisible();
      await expectSection(page, `mensaje-enviado-${name}`);
    });

    test(`too many messages @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const headers = randomIpHeader();
      await reachLimit(page, headers);
      await openForm(page);
      await page.setExtraHTTPHeaders(headers);
      await fill(page);
      await sendButton(page).click();
      await expect(section(page).getByRole("alert")).toBeVisible();
      await expectSection(page, `mensaje-limite-${name}`);
    });
  }

  for (const { name, width, height } of VIEWPORTS.slice(0, 2)) {
    test(`the menu says how many, closed and open @ ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await post(page);
      await openList(page);
      await freezeDates(page);
      await page.getByRole("button", { name: "Menú 1 sin leer" }).click();
      await expect(menuEntry(page)).toHaveAccessibleName("Mensajes 1 sin leer");
      await expectAccessible(page);
      await expectScreen(page, `mensajes-menu-${name}`);
    });
  }

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("a message arrives", async ({ page }) => {
      await page.setExtraHTTPHeaders(randomIpHeader());
      await page.goto("/");
      await fill(page);
      await sendButton(page).click();
      await expect(received(page)).toBeVisible();
      await signIn(page);
      await page.goto("/admin/mensajes");
      await expect(page.locator(".message-list li")).toHaveCount(1);
    });
  });
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`contact form @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    test("empty", async ({ page }) => {
      await openForm(page);
      await expectSection(page, `mensaje-formulario-${name}`);
    });

    test("errors", async ({ page }) => {
      await openForm(page);
      await field(page, "Correo o WhatsApp").fill("300 123");
      await sendButton(page).click();
      await expect(section(page).getByText("Marca la casilla")).toBeVisible();
      await expectSection(page, `mensaje-errores-${name}`);
    });

    test("without connection", async ({ page }) => {
      await openForm(page);
      await fill(page);
      await goOffline(page);
      await sendButton(page).click();
      await expect(section(page).getByRole("alert")).toBeVisible();
      await expectSection(page, `mensaje-sin-conexion-${name}`);
    });
  });
}
