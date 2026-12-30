import { type Page, expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  expectAccessible,
  expectNoOverflow,
  expectScreen,
  signIn,
  waitForHydration,
} from "./support/panel";

const CHANGES = { tag: "@cambia" };
const WEEKLY = "Imanes guitarra de Medellín (juego de 4)";
const TOP = [
  WEEKLY,
  "Imán chiva «Toma pues pa’ vos»",
  "Pocillo «Con cariño de Comuna 13»",
  "Taza con plato «Con cariño de Medellín»",
] as const;
const OTHER = "Vasito con plato «Recuerdo de Comuna 13»";

const weeklyBox = (page: Page) =>
  page.getByRole("checkbox", { name: "Pieza de la semana" });
const topBox = (page: Page) =>
  page.getByRole("checkbox", { name: /Los más pedidos/ });
const saveButton = (page: Page) =>
  page.getByRole("button", { name: "Guardar cambios" });
const topNames = (page: Page) =>
  page
    .getByRole("region", { name: "Los más pedidos" })
    .getByRole("article")
    .getByRole("heading");
const weeklyCard = (page: Page) =>
  page.getByRole("link", { name: /Pieza de la semana/ });

async function openProduct(page: Page, name: string): Promise<void> {
  await page.goto("/admin");
  await page.getByRole("link", { name: `Editar ${name}` }).click();
  await expect(
    page.getByRole("heading", { name: "Editar producto" }),
  ).toBeVisible();
  await waitForHydration(page);
}

async function save(page: Page): Promise<void> {
  await saveButton(page).click();
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
}

interface Marks {
  weekly?: boolean;
  top?: boolean;
}

async function mark(
  page: Page,
  name: string,
  { weekly, top }: Marks,
): Promise<void> {
  await openProduct(page, name);
  if (weekly !== undefined) await weeklyBox(page).setChecked(weekly);
  if (top !== undefined) await topBox(page).setChecked(top);
  await save(page);
}

for (const { name, width, height } of VIEWPORTS) {
  test(`a highlighted product says so @ ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signIn(page);
    await openProduct(page, WEEKLY);
    await expect(weeklyBox(page)).toBeChecked();
    await expect(topBox(page)).toBeChecked();
    await expectNoOverflow(page);
    await expectAccessible(page);
    await expectScreen(page, `destacados-marcados-${name}`);
  });
}

test.describe("choosing the highlights", CHANGES, () => {
  test.describe.configure({ mode: "serial" });
  test.beforeEach(({ page }) => signIn(page));
  test.afterEach(async ({ page }) => {
    await mark(page, OTHER, { weekly: false, top: false });
    await mark(page, WEEKLY, { weekly: true, top: true });
  });

  test("another piece of the week replaces the previous one", async ({
    page,
  }) => {
    await mark(page, OTHER, { weekly: true });
    await page.goto("/");
    await expect(weeklyCard(page)).toHaveCount(1);
    await expect(weeklyCard(page)).toContainText(OTHER);
    await openProduct(page, WEEKLY);
    await expect(weeklyBox(page)).not.toBeChecked();
  });

  test("without a piece of the week the home shows none", async ({ page }) => {
    await mark(page, WEEKLY, { weekly: false });
    await page.goto("/");
    await expect(topNames(page)).toHaveText([...TOP]);
    await expect(weeklyCard(page)).toHaveCount(0);
  });

  test("one of the most ordered gives its place to another", async ({
    page,
  }) => {
    await mark(page, WEEKLY, { top: false });
    await mark(page, OTHER, { top: true });
    await page.goto("/");
    await expect(topNames(page)).toHaveCount(4);
    await expect(topNames(page).filter({ hasText: OTHER })).toHaveCount(1);
    await expect(topNames(page).filter({ hasText: WEEKLY })).toHaveCount(0);
  });

  test("an old tab cannot mark the previous piece again", async ({
    page,
    context,
  }) => {
    await openProduct(page, WEEKLY);
    const other = await context.newPage();
    await mark(other, OTHER, { weekly: true });
    await saveButton(page).click();
    await expect(page.getByRole("alert")).toContainText(
      "Este producto cambió mientras lo editabas",
    );
    await page.goto("/");
    await expect(weeklyCard(page)).toContainText(OTHER);
  });

  for (const { name, width, height } of VIEWPORTS) {
    test(`the fifth most ordered is rejected @ ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openProduct(page, OTHER);
      await page.getByLabel("Material").fill("Resina");
      await topBox(page).check();
      await saveButton(page).click();
      await expect(topBox(page)).toHaveAccessibleDescription(
        `Ya hay cuatro: ${TOP.slice(0, 3).join(", ")} y ${TOP[3]}. Quita uno de esos primero.`,
      );
      await expect(topBox(page)).toBeFocused();
      await expect(topBox(page)).toBeChecked();
      await expect(page.getByLabel("Material")).toHaveValue("Resina");
      await expectNoOverflow(page);
      await expectAccessible(page);
      await expectScreen(page, `destacados-cinco-${name}`);

      await page.goto("/");
      await expect(topNames(page)).toHaveText([...TOP]);
    });
  }

  test("a new product that does not fit is not created", async ({ page }) => {
    await page.goto("/admin/productos/nuevo");
    await waitForHydration(page);
    await page.getByRole("textbox", { name: "Nombre" }).fill("Quinto pedido");
    await page.getByLabel("Lugar").selectOption("Guatapé");
    await page.getByLabel("Precio (COP)").fill("18.000");
    await page.getByLabel("Categoría").selectOption("Platos");
    await topBox(page).check();
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText(/^Ya hay cuatro:/)).toBeVisible();
    await page.goto("/admin");
    await expect(
      page.getByRole("link", { name: "Editar Quinto pedido" }),
    ).toHaveCount(0);
  });
});
