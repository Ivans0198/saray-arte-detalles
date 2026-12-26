import { expect, test } from "@playwright/test";

test("a visitor goes from the home page to the products", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Ver la tienda" }).click();

  await expect(page.getByRole("heading", { name: "La tienda" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(12);
});

test("a discount shows the previous price struck through", async ({ page }) => {
  await page.goto("/tienda");
  const card = page
    .getByRole("listitem")
    .filter({ hasText: "Imán Guatapé lago y Peñol" });

  await expect(card.locator("s")).toHaveText("$18.000");
  await expect(card.getByRole("strong")).toHaveText("$15.000");
});
