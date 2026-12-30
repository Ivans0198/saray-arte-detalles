import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  addUnits,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  waitForHydration,
} from "./support/panel";

const CHIVA = "Imán chiva «Toma pues pa’ vos»";
const POCILLO = "Pocillo con plato «Un detallito de Medellín»";
const TO_ORDER = "Producto de prueba por encargo";
const PRODUCTS = "**/pedido/productos*";
const NOTES = "Es para mamá 🎁\n100% regalo & sorpresa";

const summary = (page: Page) => page.getByRole("region", { name: "Resumen" });
const preview = (page: Page) => page.locator(".message-text");
const sendButton = (page: Page) =>
  page.getByRole("button", { name: "Enviar pedido por WhatsApp" });
const nowButton = (page: Page) =>
  page.getByRole("button", { name: "Pedir ahora por WhatsApp" });

/** Los chats que se abrieron. No sale a WhatsApp: responde una página vacía. */
async function watchChats(page: Page): Promise<URL[]> {
  const opened: URL[] = [];
  await page.route("https://wa.me/**", async (route) => {
    opened.push(new URL(route.request().url()));
    await route.fulfill({
      contentType: "text/html",
      body: "<p>Chat abierto</p>",
    });
  });
  return opened;
}

async function openProduct(page: Page, slug: string): Promise<void> {
  await page.goto(`/tienda/${slug}`);
  await waitForHydration(page);
}

async function add(page: Page, slug: string, quantity = 1): Promise<void> {
  await openProduct(page, slug);
  await addUnits(page, quantity);
  await page.getByRole("button", { name: "Agregar al pedido" }).click();
  await expect(page.getByRole("link", { name: "Ver mi pedido" })).toBeVisible();
}

async function openOrder(page: Page): Promise<void> {
  await page.goto("/pedido");
  await expect(summary(page)).toBeVisible();
}

async function fillCustomer(page: Page): Promise<void> {
  await page.getByLabel("Nombre").fill("Ana");
  await page.getByLabel("Ciudad").fill("Bogotá");
}

/** Desde ahora la tienda responde con otro precio para el imán. */
async function changePrice(page: Page): Promise<void> {
  await page.route(PRODUCTS, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body: body.replace('"price":12000', '"price":15000'),
    });
  });
}

async function openReadyOrder(page: Page): Promise<void> {
  await add(page, "iman-chiva", 2);
  await openOrder(page);
  await fillCustomer(page);
}

/** Retiene la respuesta de la tienda hasta que se llama lo que devuelve. */
async function holdAnswer(page: Page): Promise<() => void> {
  let release = (): void => undefined;
  const isReleased = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(PRODUCTS, async (route) => {
    await isReleased;
    await route.continue();
  });
  return release;
}

test("the order opens WhatsApp with the message that was shown", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await add(page, "prueba-por-encargo");
  await openReadyOrder(page);
  await page.getByLabel("Notas").fill(NOTES);
  const message = `¡Hola, Saray Arte & Detalles! Quiero hacer este pedido:
• 1 × ${TO_ORDER} (por encargo)
• 2 × ${CHIVA}
Total: $84.000
Nombre: Ana · Ciudad: Bogotá
Notas: ${NOTES}`;
  expect(await preview(page).textContent()).toBe(message);

  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
  expect(chats).toHaveLength(1);
  expect(chats[0]?.pathname).toBe("/573001234567");
  expect(chats[0]?.searchParams.get("text")).toBe(message);
});

test("the store never receives what the customer wrote", async ({ page }) => {
  await watchChats(page);
  const sent: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("https://wa.me/")) {
      sent.push(decodeURIComponent(request.url()), request.postData() ?? "");
    }
  });
  await openReadyOrder(page);
  await page.getByLabel("Notas").fill(NOTES);
  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
  expect(sent.join("\n")).toContain("/pedido/productos");
  expect(sent.join("\n")).not.toMatch(/Ana|Bogotá|sorpresa/);
});

test("the order is still there when coming back from WhatsApp", async ({
  page,
}) => {
  await watchChats(page);
  await openReadyOrder(page);
  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
  await page.goBack();
  await expect(summary(page)).toContainText("$24.000");
});

test("emptying the order asks first", async ({ page }) => {
  await openReadyOrder(page);
  await page.getByRole("button", { name: "Vaciar mi pedido" }).click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(summary(page)).toContainText("$24.000");
});

test("an emptied order says so, and the focus goes to the title", async ({
  page,
}) => {
  await openReadyOrder(page);
  await page.getByRole("button", { name: "Vaciar mi pedido" }).click();
  await page.getByRole("button", { name: "Vaciar", exact: true }).click();
  await expect(page.getByText("Tu pedido está vacío")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("changing the order while it is checked does not send the old one", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await openReadyOrder(page);
  const release = await holdAnswer(page);
  await sendButton(page).click();
  await expect(page.getByText("Comprobando…")).toBeVisible();
  await page.getByRole("button", { name: "Agregar uno" }).click();
  await expect(sendButton(page)).toBeVisible();
  const answered = page.waitForResponse(PRODUCTS);
  release();
  await answered;
  await expect(preview(page)).toContainText("Total: $36.000");
  expect(chats).toEqual([]);

  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
  expect(chats[0]?.searchParams.get("text")).toContain("Total: $36.000");
});

test("an order that changed and changed back can be sent", async ({ page }) => {
  await watchChats(page);
  await openReadyOrder(page);
  const release = await holdAnswer(page);
  await sendButton(page).click();
  await page.getByRole("button", { name: "Agregar uno" }).click();
  const answered = page.waitForResponse(PRODUCTS);
  release();
  await answered;
  await page.getByRole("button", { name: "Quitar uno" }).click();
  await expect(preview(page)).toContainText("Total: $24.000");
  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
});

test("leaving the screen while it is checked opens nothing", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await openReadyOrder(page);
  const release = await holdAnswer(page);
  await sendButton(page).click();
  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: "Tienda" })
    .click();
  await expect(page).toHaveURL(/\/tienda$/);
  const answered = page.waitForResponse(PRODUCTS);
  release();
  await answered;
  // Otra pantalla más: para entonces la respuesta ya se leyó.
  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: "Inicio" })
    .click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(chats).toEqual([]);
});

test("leaving opens nothing while the next screen still loads", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await openReadyOrder(page);
  const release = await holdAnswer(page);
  // La página siguiente no llega: la del pedido sigue en pantalla.
  await page.route("**/tienda.data*", () => undefined);
  await sendButton(page).click();
  const asked = page.waitForRequest("**/tienda.data*");
  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: "Tienda" })
    .click();
  await asked;
  const answered = page.waitForResponse(PRODUCTS);
  release();
  await answered;
  await expect(sendButton(page)).toBeVisible();
  expect(chats).toEqual([]);
});

test("leaving for Instagram opens nothing, and the order can be sent later", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await openReadyOrder(page);
  const release = await holdAnswer(page);
  // Instagram tarda y al final no responde: la pantalla del pedido sigue ahí.
  let fail = (): void => undefined;
  const hasFailed = new Promise<void>((resolve) => {
    fail = resolve;
  });
  await page.route("https://www.instagram.com/**", async (route) => {
    await hasFailed;
    await route.abort("aborted");
  });
  await sendButton(page).click();
  const asked = page.waitForRequest("https://www.instagram.com/**");
  // El clic no termina hasta que la navegación empieza o falla.
  const clicked = page.getByRole("link", { name: /Instagram/ }).click();
  await asked;
  const answered = page.waitForResponse(PRODUCTS);
  release();
  await answered;
  fail();
  await clicked;
  await expect(sendButton(page)).toBeVisible();
  expect(chats).toEqual([]);

  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
});

test("going back opens nothing, even if the answer arrives with it", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await add(page, "iman-chiva");
  await page.getByRole("link", { name: "Ver mi pedido" }).click();
  await fillCustomer(page);
  // Al volver, la dirección cambia antes de que la pantalla se entere: la
  // respuesta llega justo ahí.
  await page.evaluate(() => {
    const ask = window.fetch;
    window.fetch = async (input, init) => {
      const response = await ask(input, init);
      if (!String(input).includes("/pedido/productos")) return response;
      const answer: unknown = await response.json();
      await new Promise((resolve) => {
        window.addEventListener("popstate", resolve, { once: true });
      });
      return { ok: true, json: () => Promise.resolve(answer) } as Response;
    };
  });
  const answered = page.waitForResponse(PRODUCTS);
  await sendButton(page).click();
  await answered;
  await page.evaluate(() => history.back());
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(CHIVA);
  expect(chats).toEqual([]);
});

test("an order that was empty waits for its prices", async ({
  page,
  context,
}) => {
  await page.goto("/pedido");
  await expect(page.getByText("Tu pedido está vacío")).toBeVisible();
  const release = await holdAnswer(page);
  await add(await context.newPage(), "iman-chiva");
  await expect(page.getByText("Cargando tu pedido")).toBeVisible();
  await expect(page.getByText("no recibe pedidos")).toHaveCount(0);
  release();
  await expect(sendButton(page)).toBeVisible();
});

test("the message follows the quantities and the customer", async ({
  page,
}) => {
  await add(page, "iman-chiva");
  await openOrder(page);
  await expect(preview(page)).toContainText("[tu nombre]");
  await page.getByLabel("Nombre").fill("Ana");
  await page.getByRole("button", { name: "Agregar uno" }).click();
  await expect(preview(page)).toContainText(`• 2 × ${CHIVA}`);
  await expect(preview(page)).toContainText("Total: $24.000");
  await expect(preview(page)).toContainText(
    "Nombre: Ana · Ciudad: [tu ciudad]",
  );
});

test("without a name or a city nothing opens, and the field says so", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await add(page, "iman-chiva");
  await openOrder(page);
  await sendButton(page).click();
  const name = page.getByLabel("Nombre");
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Escribe tu nombre.");
  await name.fill("Ana");
  await expect(name).toHaveAccessibleDescription("");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Ciudad")).toBeFocused();
  await page.getByRole("button", { name: "Copiar mensaje" }).click();
  await expect(page.getByLabel("Ciudad")).toBeFocused();
  expect(chats).toEqual([]);
});

test("the message can be copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await add(page, "iman-chiva");
  await openOrder(page);
  await fillCustomer(page);
  await page.getByRole("button", { name: "Copiar mensaje" }).click();
  await expect(page.getByText("Mensaje copiado.")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await preview(page).textContent());
  await page.getByLabel("Nombre").fill("Luis");
  await expect(page.getByText("Mensaje copiado.")).toHaveCount(0);
});

test("a price that changed is shown before opening WhatsApp", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await add(page, "iman-chiva", 2);
  await openOrder(page);
  await fillCustomer(page);
  await changePrice(page);
  await sendButton(page).click();
  await expect(page.getByRole("alert")).toContainText("Tu pedido cambió");
  await expect(page.getByText("Antes costaba $12.000")).toBeVisible();
  await expect(summary(page)).toContainText("$30.000");
  expect(chats).toEqual([]);

  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
  expect(chats[0]?.searchParams.get("text")).toContain("Total: $30.000");
});

test("one that sold out meanwhile is left out before opening WhatsApp", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await add(page, "prueba-por-encargo");
  await openOrder(page);
  await fillCustomer(page);
  await page.route(PRODUCTS, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body: body.replace("made_to_order", "sold_out"),
    });
  });
  await sendButton(page).click();
  await expect(page.getByText("Está agotado")).toBeVisible();
  await expect(summary(page)).toContainText(
    "Nada de tu pedido está disponible",
  );
  await expect(sendButton(page)).toHaveCount(0);
  expect(chats).toEqual([]);
});

test("without connection it says so and can be sent later", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await add(page, "iman-chiva");
  await openOrder(page);
  await fillCustomer(page);
  await page.route(PRODUCTS, (route) => route.abort());
  await sendButton(page).click();
  await expect(page.getByRole("alert")).toContainText("Revisa tu conexión");
  await expect(page.getByLabel("Nombre")).toHaveValue("Ana");
  expect(chats).toEqual([]);
  await page.unroute(PRODUCTS);
  await sendButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
  expect(chats).toHaveLength(1);
});

test("what the customer wrote survives losing the connection", async ({
  page,
  context,
}) => {
  await add(page, "iman-chiva");
  await openOrder(page);
  await fillCustomer(page);
  // Otra pestaña agrega un producto: hay que consultar su precio, y no se puede.
  await page.route(PRODUCTS, (route) => route.abort());
  await add(await context.newPage(), "pocillo-con-plato-medellin");
  await expect(page.getByRole("alert")).toContainText("Revisa tu conexión");
  await page.unroute(PRODUCTS);
  await page.getByRole("button", { name: "Intentar de nuevo" }).click();
  await expect(page.getByLabel("Nombre")).toHaveValue("Ana");
  await expect(page.getByLabel("Ciudad")).toHaveValue("Bogotá");
});

test("one product is ordered from its page without touching the order", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await add(page, "iman-chiva");
  await openProduct(page, "pocillo-con-plato-medellin");
  await page.getByRole("button", { name: "Agregar uno" }).click();
  await nowButton(page).click();
  await expect(page.getByText("Chat abierto")).toBeVisible();
  expect(chats[0]?.searchParams.get("text")).toBe(
    `¡Hola, Saray Arte & Detalles! Quiero hacer este pedido:
• 2 × ${POCILLO}
Total: $60.000`,
  );
  await page.goBack();
  await expect(page.getByRole("link", { name: "Mi pedido (1)" })).toBeVisible();
});

test("the product page also checks before opening WhatsApp", async ({
  page,
}) => {
  const chats = await watchChats(page);
  await openProduct(page, "iman-chiva");
  await page.route(PRODUCTS, (route) => route.abort());
  await nowButton(page).click();
  await expect(page.getByRole("alert")).toContainText("Revisa tu conexión");
  await page.unroute(PRODUCTS);
  await changePrice(page);
  await nowButton(page).click();
  await expect(page.getByRole("alert")).toContainText("acaba de cambiar");
  expect(chats).toEqual([]);
});

test("a sold out product cannot be ordered from its page", async ({ page }) => {
  await openProduct(page, "prueba-agotado");
  await expect(nowButton(page)).toHaveCount(0);
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`sending @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`);
    }

    test("ready", async ({ page }) => {
      await openReadyOrder(page);
      await page.getByLabel("Notas").fill(NOTES);
      await expectGoodScreen(page, "envio-listo");
    });

    test("missing data", async ({ page }) => {
      await add(page, "iman-chiva", 2);
      await openOrder(page);
      await sendButton(page).click();
      await expect(page.getByText("Escribe tu ciudad.")).toBeVisible();
      await expectGoodScreen(page, "envio-faltan-datos");
    });

    test("changed", async ({ page }) => {
      await openReadyOrder(page);
      await changePrice(page);
      await sendButton(page).click();
      await expect(page.getByText("Tu pedido cambió")).toBeVisible();
      await expectGoodScreen(page, "envio-cambio");
    });

    test("offline", async ({ page }) => {
      await openReadyOrder(page);
      await page.route(PRODUCTS, (route) => route.abort());
      await sendButton(page).click();
      await expect(page.getByText("Revisa tu conexión")).toBeVisible();
      await expectGoodScreen(page, "envio-sin-conexion");
    });

    test("checking", async ({ page }) => {
      await openReadyOrder(page);
      await page.route(PRODUCTS, () => undefined);
      await sendButton(page).click();
      await expect(page.getByText("Comprobando…")).toBeVisible();
      await expectGoodScreen(page, "envio-comprobando");
    });

    test("opened", async ({ page }) => {
      await openReadyOrder(page);
      // Como en el celular: abre la aplicación y la página se queda.
      await page.route("https://wa.me/**", (route) =>
        route.fulfill({ status: 204 }),
      );
      await sendButton(page).click();
      await expect(page.getByText("Abrimos WhatsApp")).toBeVisible();
      await expectGoodScreen(page, "envio-abierto");
    });

    test("nothing available", async ({ page }) => {
      await add(page, "iman-chiva");
      await page.route(PRODUCTS, async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        await route.fulfill({
          response,
          body: body.replace("in_stock", "sold_out"),
        });
      });
      await openOrder(page);
      await expect(page.getByText("Nada de tu pedido")).toBeVisible();
      await expectGoodScreen(page, "envio-nada-disponible");
    });

    test("emptying", async ({ page }) => {
      await openReadyOrder(page);
      await page.getByRole("button", { name: "Vaciar mi pedido" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectAccessible(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expectScreen(page, `envio-vaciar-${name}`, { fullPage: false });
    });

    test("copied", async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await openReadyOrder(page);
      await page.getByRole("button", { name: "Copiar mensaje" }).click();
      await expect(page.getByText("Mensaje copiado.")).toBeVisible();
      await expectGoodScreen(page, "envio-copiado");
    });

    test("not copied", async ({ page }) => {
      await page.addInitScript(() => {
        navigator.clipboard.writeText = () => Promise.reject(new Error("No"));
      });
      await openReadyOrder(page);
      await page.getByRole("button", { name: "Copiar mensaje" }).click();
      await expect(page.getByText("No se pudo copiar")).toBeVisible();
      await expectGoodScreen(page, "envio-sin-copiar");
    });

    test("product checking", async ({ page }) => {
      await openProduct(page, "iman-chiva");
      await page.route(PRODUCTS, () => undefined);
      await nowButton(page).click();
      await expect(page.getByText("Comprobando…")).toBeVisible();
      await expectGoodScreen(page, "detalle-comprobando");
    });

    test("product offline", async ({ page }) => {
      await openProduct(page, "iman-chiva");
      await page.route(PRODUCTS, (route) => route.abort());
      await nowButton(page).click();
      await expect(page.getByText("Revisa tu conexión")).toBeVisible();
      await expectGoodScreen(page, "detalle-sin-conexion");
    });

    test("product changed", async ({ page }) => {
      await openProduct(page, "iman-chiva");
      await changePrice(page);
      // La página también lo lee con su precio nuevo.
      await page.route("**/*.data*", async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        await route.fulfill({ response, body: body.replace("12000", "15000") });
      });
      await nowButton(page).click();
      await expect(page.getByText("acaba de cambiar")).toBeVisible();
      await expect(page.locator(".product-info .price")).toHaveText("$15.000");
      await expect(page.getByText("Antes costaba $12.000")).toBeVisible();
      await expectGoodScreen(page, "detalle-cambio");
    });
  });
}
