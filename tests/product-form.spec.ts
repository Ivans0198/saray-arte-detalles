import { type Browser, type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  goOffline,
  randomIpHeader,
  signIn,
  waitForHydration,
} from "./support/panel";

// Los que cambian productos llevan @cambia: corren después de los que solo
// miran, para no mover las capturas. Cada uno usa su propio producto.
const CHANGES = { tag: "@cambia" };
const PASSWORD = "clave-solo-de-e2e";

async function openNew(page: Page): Promise<void> {
  await signIn(page);
  await page.goto("/admin/productos/nuevo");
  await waitForHydration(page);
}

async function openProduct(page: Page, name: string): Promise<void> {
  await signIn(page);
  await page.goto("/admin");
  await page.getByRole("link", { name: `Editar ${name}` }).click();
  await expect(
    page.getByRole("heading", { name: "Editar producto" }),
  ).toBeVisible();
  await waitForHydration(page);
}

async function fillRequired(page: Page, name: string): Promise<void> {
  await page.getByRole("textbox", { name: "Nombre" }).fill(name);
  await page.getByLabel("Lugar").selectOption("Guatapé");
  await page.getByLabel("Precio (COP)").fill("18.000");
  await page.getByLabel("Categoría").selectOption("Platos");
}

const save = (page: Page) =>
  page.getByRole("button", { name: "Guardar" }).click();

async function expectList(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
}

function row(page: Page, name: string) {
  return page.getByRole("listitem").filter({ hasText: name });
}

async function storeCard(browser: Browser, name: string) {
  const page = await browser.newPage();
  await page.goto("/tienda");
  return row(page, name);
}

test("the new product screen needs a session", async ({ page }) => {
  await page.goto("/admin/productos/nuevo");
  await expect(page).toHaveURL(
    "/admin/ingresar?volver=%2Fadmin%2Fproductos%2Fnuevo",
  );
});

test("a stranger cannot save a product", async ({ request }) => {
  for (const path of ["/admin/productos/nuevo", "/admin/productos/1"]) {
    const response = await request.post(path, {
      form: { name: "Intruso" },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(302);
    expect(response.headers().location).toContain("/admin/ingresar");
  }
});

test("a new product appears hidden in the panel", CHANGES, async ({ page }) => {
  await signIn(page);
  await page.goto("/admin");
  await waitForHydration(page);
  await page.getByRole("link", { name: "Nuevo producto" }).click();
  await fillRequired(page, "Plato recién creado");
  await save(page);

  await expectList(page);
  const created = row(page, "Plato recién creado");
  await expect(created).toContainText("$18.000");
  await expect(created).toContainText("Platos");
  await expect(created).toContainText("Oculto");
});

test(
  "a discount is shown in the store and can be removed",
  CHANGES,
  async ({ page, browser }) => {
    const name = "Imán chiva «Toma pues pa’ vos»";
    await openProduct(page, name);
    await page.getByLabel("Precio (COP)").fill("18.000");
    await page.getByLabel("Precio con descuento").fill("15.000");
    await save(page);
    await expectList(page);
    const card = await storeCard(browser, name);
    await expect(card.locator("s")).toHaveText("$18.000");
    await expect(card.getByRole("strong")).toHaveText("$15.000");

    await openProduct(page, name);
    await page.getByLabel("Precio con descuento").fill("");
    await save(page);
    await expectList(page);
    const plain = await storeCard(browser, name);
    await expect(plain.locator("s")).toHaveCount(0);
    await expect(plain.getByRole("strong")).toHaveText("$18.000");
  },
);

test(
  "a sold out product is marked in the store",
  CHANGES,
  async ({ page, browser }) => {
    const name = "Imán guacamaya «Aquí te traje mor»";
    await openProduct(page, name);
    await page.getByLabel("Disponibilidad").selectOption("Agotado");
    await save(page);
    await expectList(page);
    await expect(await storeCard(browser, name)).toContainText("Agotado");
  },
);

test("pressing save twice creates one product", CHANGES, async ({ page }) => {
  await openNew(page);
  await fillRequired(page, "Plato de doble clic");
  await page
    .getByRole("button", { name: "Guardar" })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expectList(page);
  await expect(row(page, "Plato de doble clic")).toHaveCount(1);
});

test("a wrong discount is not saved and keeps what was typed", async ({
  page,
}) => {
  await openNew(page);
  await fillRequired(page, "Plato con error");
  const discount = page.getByLabel("Precio con descuento");
  await discount.fill("18.000");
  await save(page);

  await expect(discount).toBeFocused();
  await expect(discount).toHaveAccessibleDescription(
    /tiene que ser menor que el precio/,
  );
  await expect(page.getByLabel("Nombre")).toHaveValue("Plato con error");
  await expect(page.getByLabel("Categoría")).toHaveValue("4");
  await expect(page.getByLabel("Lugar")).toHaveValue("Guatapé");
});

test(
  "a product changed on another device warns before replacing it",
  CHANGES,
  async ({ page, browser }) => {
    const name = "Imán Pueblito Paisa «Un detallito de Medellín»";
    await openProduct(page, name);
    const other = await browser.newPage();
    await openProduct(other, name);
    await other.getByLabel("Material").fill("Desde el otro");
    await save(other);
    await expectList(other);

    await page.getByLabel("Material").fill("Desde este");
    await save(page);
    await expect(page.getByRole("alert")).toContainText(
      "cambió mientras lo editabas",
    );
    // Enter en un campo guarda, pero no elige reemplazar.
    await page.getByLabel("Material").press("Enter");
    await expect(
      page.getByRole("button", { name: "Guardar cambios" }),
    ).toBeEnabled();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByLabel("Material")).toHaveValue("Desde este");
    await page.getByRole("button", { name: "Reemplazar con lo mío" }).click();
    await expectList(page);

    await openProduct(page, name);
    await expect(page.getByLabel("Material")).toHaveValue("Desde este");
  },
);

test(
  "after the warning the other version can be kept",
  CHANGES,
  async ({ page, browser }) => {
    const name = "Platos decorativos pintados a mano";
    await openProduct(page, name);
    const other = await browser.newPage();
    await openProduct(other, name);
    await other.getByLabel("Material").fill("Desde el otro");
    await save(other);
    await expectList(other);

    await page.getByLabel("Material").fill("Desde este");
    await save(page);
    await page.getByRole("link", { name: "Descartar lo mío" }).click();
    await expect(page.getByLabel("Material")).toHaveValue("Desde el otro");
  },
);

test(
  "an expired session gives back what was typed",
  CHANGES,
  async ({ page, browser }) => {
    const name = "Vasito con plato «Recuerdo de Comuna 13»";
    await openProduct(page, name);
    await page.getByLabel("Material").fill("Barro");
    await page.context().clearCookies();
    await save(page);

    await expect(page).toHaveURL(/\/admin\/ingresar\?volver=/);
    await page.setExtraHTTPHeaders(randomIpHeader());
    await page.getByLabel("Correo").fill("admin@example.test");
    await page.getByLabel("Contraseña").fill(PASSWORD);
    await page.getByRole("button", { name: "Ingresar" }).click();

    await expect(page.getByRole("status")).toContainText(
      "Recuperamos lo que habías escrito",
    );
    await expect(page.getByLabel("Material")).toHaveValue("Barro");
    await save(page);
    await expectList(page);
    const second = await browser.newPage();
    await openProduct(second, name);
    await expect(second.getByLabel("Material")).toHaveValue("Barro");
    await expect(second.getByRole("status")).toHaveCount(0);
  },
);

test(
  "without connection it says so and can be retried",
  CHANGES,
  async ({ page, context }) => {
    await openNew(page);
    await fillRequired(page, "Plato sin conexión");
    await goOffline(page);
    await save(page);
    await expect(page.getByRole("alert")).toContainText(
      "Puede que no se haya guardado",
    );
    await expect(page.getByLabel("Nombre")).toHaveValue("Plato sin conexión");

    await context.setOffline(false);
    await save(page);
    await expectList(page);
    await expect(row(page, "Plato sin conexión")).toHaveCount(1);
  },
);

test("a server failure keeps what was typed", async ({ page }) => {
  await openNew(page);
  await fillRequired(page, "Plato con falla");
  await page.route("**/*.data", (route) =>
    route.fulfill({ status: 500, body: "falla" }),
  );
  await save(page);
  await expect(page.getByRole("alert")).toContainText(
    "Puede que no se haya guardado",
  );
  await expect(page.getByLabel("Nombre")).toHaveValue("Plato con falla");
});

test(
  "a reply lost on the way does not warn about another device",
  CHANGES,
  async ({ page }) => {
    await openProduct(page, "Pocillo con plato «Un detallito de Medellín»");
    await page.getByLabel("Material").fill("Cerámica");
    await page.route("**/*.data", async (route) => {
      await route.fetch();
      await route.abort();
    });
    await save(page);
    await expect(page.getByRole("alert")).toBeVisible();
    await page.unroute("**/*.data");
    await save(page);
    await expectList(page);
  },
);

test("leaving with unsaved changes asks first", async ({ page }) => {
  await openNew(page);
  await page.getByLabel("Nombre").fill("Sin guardar");
  const back = page.getByRole("link", { name: "← Productos" });
  await back.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("¿Descartar los cambios?");
  await dialog.getByRole("button", { name: "Seguir editando" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel("Nombre")).toHaveValue("Sin guardar");

  await back.click();
  await dialog.getByRole("button", { name: "Descartar" }).click();
  await expectList(page);
});

test("closing the page with unsaved changes asks first", async ({ page }) => {
  await openNew(page);
  await page.getByLabel("Nombre").fill("Sin guardar");
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await expect(page.getByLabel("Nombre")).toHaveValue("Sin guardar");
});

test("without changes it leaves without asking", async ({ page }) => {
  await openNew(page);
  await page.getByLabel("Nombre").fill("Algo");
  await page.getByLabel("Nombre").fill("");
  await page.getByRole("link", { name: "← Productos" }).click();
  await expectList(page);
});

test("the preview shows the card and changes nothing", async ({
  page,
  browser,
}) => {
  const name = "Pocillo «Con cariño de Comuna 13»";
  await openProduct(page, name);
  await page.getByLabel("Nombre").fill("Pocillo de la vista previa");
  await page.getByLabel("Precio con descuento").fill("20000");
  const open = page.getByRole("button", { name: "Vista previa" });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Vista previa" });
  await expect(dialog).toContainText("Pocillo de la vista previa");
  await expect(dialog.getByRole("button", { name: /Agregar/ })).toHaveCount(0);
  await expect(dialog.locator("s")).toHaveText("$25.000");
  await expect(dialog.getByRole("strong")).toHaveText("$20.000");

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(await storeCard(browser, name)).toHaveCount(1);
});

test("the preview says what to fix first", async ({ page }) => {
  await openNew(page);
  await page.getByRole("button", { name: "Vista previa" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Nombre")).toBeFocused();
  await expect(page.getByLabel("Nombre")).toHaveAccessibleDescription(
    "Escribe el nombre.",
  );
});

test("a product that does not exist says so and leads back", async ({
  page,
}) => {
  await signIn(page);
  for (const id of ["99999", "abc"]) {
    const response = await page.goto(`/admin/productos/${id}`);
    expect(response?.status()).toBe(404);
  }
  await page.getByRole("link", { name: "Volver a los productos" }).click();
  await expectList(page);
});

test("saving a product deleted elsewhere says it is gone", async ({ page }) => {
  await signIn(page);
  const response = await page.request.post("/admin/productos/99999", {
    form: {
      name: "Ya no está",
      place: "Guatapé",
      categoryId: "1",
      availability: "in_stock",
      price: "18000",
      version: "1",
    },
  });
  expect(response.status()).toBe(404);
});

test.describe("before the page finishes loading", () => {
  test.use({ javaScriptEnabled: false });

  test("the errors keep what was typed", async ({ page }) => {
    await signIn(page);
    await page.goto("/admin/productos/nuevo");
    await fillRequired(page, "Plato sin JavaScript");
    await page.getByLabel("Precio con descuento").fill("90000");
    await save(page);
    await expect(page.getByLabel("Nombre")).toHaveValue("Plato sin JavaScript");
    await expect(page.getByLabel("Categoría")).toHaveValue("4");
    await expect(
      page.getByText("El descuento tiene que ser menor"),
    ).toBeVisible();
  });
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`product form @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      // En la página completa, la barra de guardar taparía un campo.
      await page.addStyleTag({
        content: ".product-form-actions { position: static !important; }",
      });
      await expectScreen(page, `${screen}-${name}`);
    }

    /** Solo lo que se ve sin desplazarse: una ventana o la barra de guardar. */
    async function expectGoodView(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`, { fullPage: false });
    }

    test("new", async ({ page }) => {
      await openNew(page);
      await expectGoodView(page, "producto-nuevo-barra");
      await expectGoodScreen(page, "producto-nuevo");
    });

    test("errors", async ({ page }) => {
      await openNew(page);
      await page.getByLabel("Precio con descuento").fill("mucho");
      await save(page);
      await expect(page.getByLabel("Nombre")).toBeFocused();
      await expectGoodScreen(page, "producto-errores");
    });

    test("saving", async ({ page }) => {
      await openNew(page);
      await fillRequired(page, "Plato nuevo");
      // Se queda sin respuesta: la pantalla sigue guardando.
      await page.route("**/*.data", () => undefined);
      await save(page);
      const button = page.getByRole("button", { name: "Guardando…" });
      await expect(button).toBeDisabled();
      // Llenar los campos baja la página: se captura siempre desde arriba.
      await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
      });
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      await expectGoodView(page, "producto-guardando");
    });

    test("edit", async ({ page }) => {
      await openProduct(page, "Imán Guatapé lago y Peñol");
      await expectGoodScreen(page, "producto-editar");
    });

    test("preview", async ({ page }) => {
      await openProduct(page, "Imán Guatapé lago y Peñol");
      await page.getByLabel("Disponibilidad").selectOption("Por encargo");
      await page.getByRole("button", { name: "Vista previa" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectGoodView(page, "producto-previa");
    });

    test("preview without a photo", async ({ page }) => {
      await openNew(page);
      await fillRequired(page, "Plato nuevo");
      await page.getByRole("button", { name: "Vista previa" }).click();
      await expect(page.getByRole("dialog")).toContainText("Sin foto");
      await expectGoodView(page, "producto-previa-sin-foto");
    });

    test("discard question", async ({ page }) => {
      await openNew(page);
      await page.getByLabel("Nombre").fill("Sin guardar");
      await page.getByRole("link", { name: "← Productos" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectGoodView(page, "producto-descartar");
    });

    test("changed on another device", async ({ page }) => {
      await openProduct(page, "Imán Guatapé lago y Peñol");
      await page.getByLabel("Material").fill("Cerámica");
      // Una versión que nunca existió vale como una vieja, sin cambiar nada.
      await page
        .locator("input[name=version]")
        .evaluate((input: HTMLInputElement) => {
          input.value = "0";
          input.form?.requestSubmit();
        });
      await expect(page.getByRole("alert")).toBeVisible();
      await expectGoodScreen(page, "producto-cambiado");
    });

    test("without connection", async ({ page }) => {
      await openNew(page);
      await fillRequired(page, "Plato nuevo");
      await goOffline(page);
      await save(page);
      await expect(page.getByRole("alert")).toBeVisible();
      await expectGoodScreen(page, "producto-sin-conexion");
    });

    test("recovered draft", async ({ page }) => {
      await openNew(page);
      await fillRequired(page, "Plato recuperado");
      await page.context().clearCookies();
      await save(page);
      await expect(page).toHaveURL(/\/admin\/ingresar/);
      await signIn(page);
      await page.goto("/admin/productos/nuevo");
      await expect(page.getByLabel("Nombre")).toHaveValue("Plato recuperado");
      await expectGoodScreen(page, "producto-recuperado");
    });

    test("missing product", async ({ page }) => {
      await signIn(page);
      await page.goto("/admin/productos/99999");
      await expectGoodScreen(page, "producto-no-existe");
    });
  });
}
