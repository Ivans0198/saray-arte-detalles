import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  signIn,
  waitForHydration,
} from "./support/panel";
import { createPng } from "./support/photo-file";

// El recorrido de specs/22-pedir-por-whatsapp/quickstart.md, en el celular. La
// clienta y la administradora usan navegadores distintos.
const [{ width, height }] = VIEWPORTS;
const FIRST = "Llavero del pedido";
const SECOND = "Plato del pedido";
const RED = [215, 38, 30] as const;
const BLUE = [30, 80, 200] as const;
const NEW_PRICE = 50_000;
const PANEL_LINKS = 'a[href^="/admin"]';

test.use({ viewport: { width, height } });

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const footerLinks = (page: Page) =>
  page
    .getByRole("contentinfo")
    .getByRole("list", { name: "Contacto" })
    .getByRole("link");
const summary = (page: Page) => page.getByRole("region", { name: "Resumen" });

/** El total de un texto como «Total: $90.000», en pesos. */
function totalIn(text: string): number {
  const [, digits = ""] = /Total\D*([\d.]+)/.exec(text) ?? [];
  return Number(digits.replaceAll(".", ""));
}

/** Cada pantalla cabe en el celular, se puede usar y no lleva al panel. */
async function expectGoodPage(shop: Page): Promise<void> {
  await expectNoOverflow(shop);
  await expectAccessible(shop);
  await expect(shop.locator(PANEL_LINKS)).toHaveCount(0);
}

async function saveContact(
  admin: Page,
  contact: Record<string, string>,
): Promise<void> {
  await admin.goto("/admin/contacto");
  await waitForHydration(admin);
  for (const [label, value] of Object.entries(contact)) {
    await admin.getByRole("textbox", { name: label }).fill(value);
  }
  await press(admin, "Guardar");
}

async function openInPanel(admin: Page, name: string): Promise<void> {
  await admin.goto("/admin");
  await admin.getByRole("link", { name: `Editar ${name}` }).click();
  await expect(
    admin.getByRole("heading", { name: "Editar producto" }),
  ).toBeVisible();
}

async function saveProduct(admin: Page): Promise<void> {
  await press(admin, "Guardar cambios");
  await expect(admin.getByRole("heading", { name: "Productos" })).toBeVisible();
}

async function openFromStore(shop: Page, name: string): Promise<void> {
  await shop.goto("/tienda");
  await waitForHydration(shop);
  await shop.getByRole("link", { name }).click();
  await expect(shop.getByRole("heading", { level: 1, name })).toBeVisible();
}

/** Crea un producto con sus fotos y lo muestra en la tienda. */
async function createProduct(
  admin: Page,
  {
    name,
    photos,
  }: { name: string; photos: (readonly [number, number, number])[] },
): Promise<void> {
  await admin.goto("/admin/productos/nuevo");
  await waitForHydration(admin);
  await admin.getByRole("textbox", { name: "Nombre" }).fill(name);
  await admin.getByLabel("Lugar").selectOption("Guatapé");
  await admin.getByLabel("Precio (COP)").fill("25.000");
  await admin.getByLabel("Categoría").selectOption("Platos");
  await admin.getByLabel("Subir foto").setInputFiles(
    photos.map((color, index) => ({
      name: `${index}.png`,
      mimeType: "image/png",
      buffer: createPng([60, 40], color),
    })),
  );
  await expect(
    admin.getByRole("list", { name: "Fotos" }).getByRole("listitem"),
  ).toHaveCount(photos.length);
  await press(admin, "Guardar");
  await admin.getByRole("checkbox", { name: `tienda: ${name}` }).click();
  await expect(
    admin.getByRole("listitem").filter({ hasText: name }),
  ).toContainText("Visible");
}

async function deleteProduct(admin: Page, name: string): Promise<void> {
  await admin.goto("/admin");
  const links = admin.getByRole("link", { name: `Editar ${name}` });
  // Si el recorrido falló antes de crearlo, no hay nada que eliminar.
  for (const link of await links.all()) {
    const path = (await link.getAttribute("href")) ?? "";
    const response = await admin.request.post(path, {
      form: { intent: "delete" },
    });
    expect(response.ok(), `no se eliminó ${name}`).toBe(true);
  }
}

// Todo queda como estaba, aunque el recorrido falle: el contacto es de todos.
test.afterEach(async ({ page }) => {
  await deleteProduct(page, FIRST);
  await deleteProduct(page, SECOND);
  const response = await page.request.post("/admin/contacto", {
    form: {
      whatsapp: "300 123 4567",
      instagram: "@tienda.prueba",
      email: "tienda@example.test",
    },
  });
  expect(response.status(), "no se guardó el contacto").toBe(200);
});

test(
  "an order goes from the store to WhatsApp on a phone",
  { tag: "@cambia" },
  async ({ page: admin, browser, baseURL }) => {
    test.slow();
    await signIn(admin);
    await createProduct(admin, { name: FIRST, photos: [RED, BLUE] });
    await createProduct(admin, { name: SECOND, photos: [BLUE] });
    const customer = await browser.newContext({
      baseURL,
      viewport: { width, height },
    });
    let shop = await customer.newPage();

    await test.step("1. without a contact the store offers none", async () => {
      await saveContact(admin, { WhatsApp: "", Instagram: "", Correo: "" });
      await expect(admin.getByText("Guardamos el contacto")).toBeVisible();
      await shop.goto("/tienda");
      await expect(footerLinks(shop)).toHaveCount(0);
      await expectGoodPage(shop);
      await admin.goto("/admin");
      await expect(admin.getByText("Falta el WhatsApp")).toBeVisible();
    });

    await test.step("2. the contact is written, and a wrong one refused", async () => {
      await saveContact(admin, { WhatsApp: "300 123" });
      await expect(
        admin.getByRole("textbox", { name: "WhatsApp" }),
      ).toHaveAttribute("aria-invalid", "true");
      await saveContact(admin, {
        WhatsApp: "300 123 4567",
        Instagram: "@prueba",
        Correo: "prueba@example.test",
      });
      await expect(admin.getByText("Guardamos el contacto")).toBeVisible();
      await shop.goto("/");
      await expect(footerLinks(shop)).toHaveCount(3);
      await expectGoodPage(shop);
    });

    await test.step("3. a product is seen on its page", async () => {
      await openFromStore(shop, FIRST);
      await expect(
        shop.getByRole("heading", { name: "También te puede gustar" }),
      ).toBeVisible();
      await press(shop, "Ver la foto 2 de 2");
      await expect(
        shop.getByRole("img", { name: `${FIRST}, foto 2 de 2` }),
      ).toBeVisible();
      await expectGoodPage(shop);
    });

    await test.step("4. the order is still there after closing", async () => {
      await press(shop, "Agregar uno");
      await press(shop, "Agregar al pedido");
      await openFromStore(shop, SECOND);
      await press(shop, "Agregar al pedido");
      await expect(
        shop.getByRole("link", { name: "Mi pedido (3)" }),
      ).toBeVisible();
      await shop.close();
      shop = await customer.newPage();
      await shop.goto("/");
      await shop.getByRole("link", { name: "Mi pedido (3)" }).click();
      await expect(shop.getByRole("main").getByRole("listitem")).toHaveCount(2);
      await expectGoodPage(shop);
    });

    await test.step("5. the changes of the panel reach the order", async () => {
      await openInPanel(admin, FIRST);
      await admin.getByLabel("Precio (COP)").fill("50.000");
      await saveProduct(admin);
      await openInPanel(admin, SECOND);
      await admin.getByLabel("Disponibilidad").selectOption("Agotado");
      await saveProduct(admin);

      await shop.reload();
      await expect(shop.getByText("Antes costaba $25.000")).toBeVisible();
      await expect(shop.getByText("Está agotado")).toBeVisible();
      await expect(summary(shop)).toContainText("$100.000");
      await expectGoodPage(shop);
    });

    await test.step("6. the order goes to WhatsApp as it was shown", async () => {
      const chats: URL[] = [];
      await customer.route("https://wa.me/**", async (route) => {
        chats.push(new URL(route.request().url()));
        await route.fulfill({ status: 204 });
      });
      await press(shop, "Enviar pedido por WhatsApp");
      await expect(shop.getByText("Escribe tu nombre.")).toBeVisible();
      await expectGoodPage(shop);
      expect(chats).toHaveLength(0);

      await shop.getByLabel("Nombre").fill("Ana");
      await shop.getByLabel("Ciudad").fill("Bogotá");
      await press(shop, "Enviar pedido por WhatsApp");
      await expect.poll(() => chats.length).toBe(1);
      const message = chats[0]?.searchParams.get("text") ?? "";
      expect(chats[0]?.pathname).toBe("/573001234567");
      expect(message).toBe(await shop.locator(".message-text").textContent());
      expect(totalIn(message)).toBe(2 * NEW_PRICE);
      expect(totalIn(await summary(shop).innerText())).toBe(2 * NEW_PRICE);
      await expectGoodPage(shop);
    });
    await customer.close();
  },
);
