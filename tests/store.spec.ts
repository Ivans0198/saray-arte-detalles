import { expect, test } from "@playwright/test";

// Los 12 del catálogo de ejemplo y los dos de tests/support/datos-e2e.sql.
const VISIBLE_PRODUCTS = 14;

test("a visitor goes from the home page to the products", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Ver la tienda" }).click();

  await expect(page.getByRole("heading", { name: "La tienda" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(
    VISIBLE_PRODUCTS,
  );
});

test("a discount shows the previous price struck through", async ({ page }) => {
  await page.goto("/tienda");
  const card = page
    .getByRole("listitem")
    .filter({ hasText: "Imán Guatapé lago y Peñol" });

  await expect(card.locator("s")).toHaveText("$18.000");
  await expect(card.getByRole("strong")).toHaveText("$15.000");
});

test("sold out and made to order products are marked", async ({ page }) => {
  await page.goto("/tienda");
  const card = (name: string) =>
    page.getByRole("listitem").filter({ hasText: name });

  await expect(
    card("Producto de prueba agotado").getByText("Agotado", { exact: true }),
  ).toBeVisible();
  await expect(card("Producto de prueba por encargo")).toContainText(
    "Por encargo",
  );
  await expect(card("Imán guacamaya")).not.toContainText("En existencia");
});
