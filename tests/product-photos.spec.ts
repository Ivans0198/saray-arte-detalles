import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  goOffline,
  signIn,
  waitForHydration,
} from "./support/panel";
import { BROKEN_HEIC, createPng } from "./support/photo-file";

const CHANGES = { tag: "@cambia" };
const RED = [215, 38, 30] as const;
const BLUE = [30, 80, 200] as const;
const VISIBLE_PRODUCT = "Imán Guatapé lago y Peñol";

function png(
  name: string,
  color: readonly [number, number, number],
  size: readonly [number, number] = [60, 40],
) {
  return { name, mimeType: "image/png", buffer: createPng(size, color) };
}

function realPhoto(name: string) {
  return {
    name,
    mimeType: "image/jpeg",
    buffer: readFileSync(`public/fotos/${name}`),
  };
}
const THREE_PHOTOS = [
  realPhoto("pocillo-con-plato-medellin.jpg"),
  realPhoto("pocillo-con-plato-medellin-2.jpg"),
  realPhoto("pocillo-con-plato-medellin-3.jpg"),
];
const REFUSED = [
  { name: "notas.txt", mimeType: "text/plain", buffer: Buffer.from("hola") },
  { name: "IMG_0412.heic", mimeType: "image/heic", buffer: BROKEN_HEIC },
  {
    name: "enorme.png",
    mimeType: "image/png",
    buffer: Buffer.concat([createPng([1, 1], RED), Buffer.alloc(10 * 2 ** 20)]),
  },
];

const picker = (page: Page) => page.getByLabel("Subir foto");
const photos = (page: Page) =>
  page.getByRole("list", { name: "Fotos" }).getByRole("listitem");
const save = (page: Page) =>
  page.getByRole("button", { name: "Guardar" }).click();

async function openNew(page: Page): Promise<void> {
  await signIn(page);
  await page.goto("/admin/productos/nuevo");
  await waitForHydration(page);
}

async function openProduct(page: Page, name: string): Promise<void> {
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

/** El color y el tamaño de la foto de esa tarjeta de la tienda. */
async function storePhoto(page: Page, name: string) {
  await page.goto("/tienda");
  const image = page.getByRole("img", { name });
  await image.scrollIntoViewIfNeeded();
  return image.evaluate(async (element: HTMLImageElement) => {
    await element.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    context?.drawImage(element, 0, 0, 1, 1);
    const [red = 0, , blue = 0] = context?.getImageData(0, 0, 1, 1).data ?? [];
    return {
      src: element.src,
      size: [element.naturalWidth, element.naturalHeight],
      color: red > blue ? "red" : "blue",
    };
  });
}

test(
  "photos are uploaded, ordered with the keyboard and removed",
  CHANGES,
  async ({ page }) => {
    const name = "Plato con fotos";
    await openNew(page);
    await fillRequired(page, name);
    await picker(page).setInputFiles([
      png("grande.png", RED, [3000, 2000]),
      png("azul.png", BLUE),
    ]);
    await expect(photos(page)).toHaveCount(2);
    await expect(photos(page).first()).toContainText("Principal");
    await save(page);
    await page.getByRole("checkbox", { name }).click();
    await expect(page.getByRole("checkbox", { name })).toBeChecked();
    await expect(page.getByRole("checkbox", { name })).toBeEnabled();
    const first = await storePhoto(page, name);
    expect(first).toMatchObject({ color: "red", size: [1600, 1067] });
    const answer = await page.request.get(first.src);
    expect(answer.headers()["content-type"]).toBe("image/jpeg");

    await openProduct(page, name);
    await page.getByRole("button", { name: "Mover antes la foto 2" }).focus();
    await page.keyboard.press("Enter");
    // El foco sigue en la foto que se movió.
    await expect(
      page.getByRole("button", { name: "Mover después la foto 1" }),
    ).toBeFocused();
    await expect(page.getByText("Ahora es la foto 1 de 2")).toBeAttached();
    await save(page);
    await expect(
      page.getByRole("heading", { name: "Productos" }),
    ).toBeVisible();
    expect(await storePhoto(page, name)).toMatchObject({ color: "blue" });

    await openProduct(page, name);
    await page.getByRole("button", { name: "Quitar la foto 2" }).click();
    await expect(page.getByText("Foto quitada. Quedan 1")).toBeAttached();
    await expect(photos(page)).toHaveCount(1);
    await save(page);
    await expect(
      page.getByRole("heading", { name: "Productos" }),
    ).toBeVisible();
    // Se pide de nuevo: el navegador guarda la foto un año.
    const gone = await page.request.get(first.src);
    expect(gone.status()).toBe(404);
  },
);

test(
  "without connection the photos stay and can be saved later",
  CHANGES,
  async ({ page, context }) => {
    await openNew(page);
    await fillRequired(page, "Plato sin señal");
    await picker(page).setInputFiles(png("rojo.png", RED));
    await expect(photos(page)).toHaveCount(1);
    await goOffline(page);
    await save(page);
    await expect(page.getByRole("alert")).toContainText(
      "Puede que no se haya guardado",
    );
    await expect(photos(page)).toHaveCount(1);
    await context.setOffline(false);
    await save(page);
    const row = page
      .getByRole("listitem")
      .filter({ hasText: "Plato sin señal" });
    await expect(row.locator("img")).toHaveAttribute("src", /^\/media\//);
  },
);

test("a file that cannot be read does not block the form", async ({ page }) => {
  // Como una foto que sigue en la nube y no hay conexión.
  await page.addInitScript(() => {
    Blob.prototype.arrayBuffer = () => Promise.reject(new Error("sin leer"));
  });
  await openNew(page);
  await picker(page).setInputFiles(png("nube.png", RED));
  await expect(page.getByRole("alert")).toContainText(
    "«nube.png» no se pudo leer",
  );
  await expect(page.getByRole("button", { name: "Guardar" })).toBeEnabled();
});

test("the photo is seen in the preview", async ({ page }) => {
  await openNew(page);
  await fillRequired(page, "Plato nuevo");
  await picker(page).setInputFiles(png("rojo.png", RED));
  await expect(photos(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Vista previa" }).click();
  await expect(
    page.getByRole("dialog").getByRole("img", { name: "Plato nuevo" }),
  ).toBeVisible();
});

test("a refused file does not stop the good ones", async ({ page }) => {
  await openNew(page);
  await picker(page).setInputFiles([...REFUSED, png("rojo.png", RED)]);
  await expect(photos(page)).toHaveCount(1);
  const problems = page.getByRole("alert").getByRole("listitem");
  await expect(problems).toHaveText([
    /«notas.txt» no es una foto JPG, PNG o WebP/,
    /«IMG_0412.heic».*JPG/,
    /«enorme.png».*10 MB/,
  ]);
  await picker(page).setInputFiles(png("azul.png", BLUE));
  await expect(photos(page)).toHaveCount(2);
  await expect(problems).toHaveCount(0);
});

test("a refused file does not count as a change", async ({ page }) => {
  await signIn(page);
  await openProduct(page, VISIBLE_PRODUCT);
  await picker(page).setInputFiles(REFUSED);
  await expect(page.getByRole("alert")).toBeVisible();
  // Enviarlas pisaría las que se agreguen en otro dispositivo.
  await expect(page.locator("[name=photoOrder]")).toHaveCount(0);
  await page.getByRole("link", { name: "← Productos" }).click();
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
});

test("no more than 8 photos fit", async ({ page }) => {
  await openNew(page);
  const ten = Array.from({ length: 10 }, (_, index) =>
    png(`${index}.png`, RED),
  );
  await picker(page).setInputFiles(ten);
  await expect(photos(page)).toHaveCount(8);
  await expect(page.getByRole("alert")).toContainText("8 fotos");
  await expect(picker(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Quitar la foto 8" }).click();
  await expect(picker(page)).toBeFocused();
});

test("changing only the photos asks before leaving", async ({ page }) => {
  await openNew(page);
  await picker(page).setInputFiles(png("rojo.png", RED));
  await expect(photos(page)).toHaveCount(1);
  await page.getByRole("link", { name: "← Productos" }).click();
  await expect(page.getByRole("dialog")).toContainText("¿Descartar");
});

test("the server refuses a photo that is not one", async ({ page }) => {
  await signIn(page);
  const response = await page.request.post("/admin/productos/nuevo", {
    multipart: {
      name: "Plato intruso",
      place: "Guatapé",
      categoryId: "4",
      availability: "in_stock",
      price: "1000",
      photoOrder: '[{"file":0}]',
      photoFile: REFUSED[0] ?? "",
    },
  });
  expect(response.status()).toBe(400);
  expect(await response.text()).toContain("JPG, PNG o WebP");
});

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`product photos @ ${name}`, () => {
    test.use({ viewport: { width, height } });

    async function expectGoodScreen(page: Page, screen: string) {
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `${screen}-${name}`);
    }

    test("several", async ({ page }) => {
      await openNew(page);
      await picker(page).setInputFiles(THREE_PHOTOS);
      await expect(photos(page)).toHaveCount(3);
      await expectGoodScreen(page, "fotos-varias");
    });

    test("refused files", async ({ page }) => {
      await openNew(page);
      await picker(page).setInputFiles(REFUSED);
      await expect(page.getByRole("alert")).toBeVisible();
      await expectGoodScreen(page, "fotos-rechazadas");
    });

    test("preparing: it cannot be saved yet", async ({ page }) => {
      // La reducción nunca termina.
      await page.addInitScript(() => {
        HTMLCanvasElement.prototype.toBlob = () => undefined;
      });
      await openNew(page);
      await picker(page).setInputFiles(THREE_PHOTOS);
      await expect(page.getByText("Preparando las fotos…")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Guardar" }),
      ).toBeDisabled();
      await expectGoodScreen(page, "fotos-preparando");
    });

    test("eight, the maximum", async ({ page }) => {
      await openNew(page);
      await picker(page).setInputFiles([
        ...THREE_PHOTOS,
        ...THREE_PHOTOS,
        ...THREE_PHOTOS,
      ]);
      await expect(photos(page)).toHaveCount(8);
      await expectGoodScreen(page, "fotos-maximo");
    });

    test("the last photo of a visible product", async ({ page }) => {
      await signIn(page);
      await openProduct(page, VISIBLE_PRODUCT);
      await page.getByRole("button", { name: "Quitar la foto 1" }).click();
      await save(page);
      await expect(
        page.getByText("Este producto se ve en la tienda"),
      ).toBeVisible();
      await expect(photos(page)).toHaveCount(0);
      await expectGoodScreen(page, "fotos-ultima");
    });

    test(
      "replacing does not lose photos removed on another device",
      CHANGES,
      async ({ page }) => {
        const product = `Plato de dos dispositivos ${name}`;
        const list = page.getByRole("heading", { name: "Productos" });
        await openNew(page);
        await fillRequired(page, product);
        await picker(page).setInputFiles(THREE_PHOTOS.slice(0, 2));
        await expect(photos(page)).toHaveCount(2);
        await save(page);
        await expect(list).toBeVisible();
        await openProduct(page, product);

        const other = await page.context().newPage();
        await openProduct(other, product);
        await other.getByRole("button", { name: "Quitar la foto 1" }).click();
        await save(other);
        await expect(
          other.getByRole("heading", { name: "Productos" }),
        ).toBeVisible();

        await page
          .getByRole("button", { name: "Mover antes la foto 2" })
          .click();
        await save(page);
        await page
          .getByRole("button", { name: "Reemplazar con lo mío" })
          .click();
        await expect(
          page.getByText("La foto 2 se quitó en otro dispositivo"),
        ).toBeVisible();
        await expect(photos(page)).toHaveCount(2);
        await expectGoodScreen(page, "fotos-quitada");

        await page.getByRole("button", { name: "Quitar la foto 2" }).click();
        await save(page);
        // Ya es igual a lo que se guardó en el otro: no hay qué reemplazar.
        await expect(list).toBeVisible();
        await openProduct(page, product);
        await expect(photos(page)).toHaveCount(1);
      },
    );

    test("after signing in again", async ({ page }) => {
      await openNew(page);
      await fillRequired(page, "Plato recuperado");
      await picker(page).setInputFiles(THREE_PHOTOS);
      await expect(photos(page)).toHaveCount(3);
      await page.context().clearCookies();
      await save(page);
      await expect(page).toHaveURL(/\/admin\/ingresar/);
      await signIn(page);
      await page.goto("/admin/productos/nuevo");
      await expect(page.getByRole("status")).toContainText(
        "menos los cambios en las fotos",
      );
      await expect(photos(page)).toHaveCount(0);
      await expectGoodScreen(page, "fotos-sin-recuperar");
    });
  });
}
