import { type Page, expect, test } from "@playwright/test";

async function signIn(page: Page, password: string) {
  await page.goto("/admin/ingresar");
  await page.getByLabel("Correo").fill("admin@example.test");
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

test("the panel sends a stranger to sign in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/ingresar$/);
});

test("a wrong password says so and stays out", async ({ page }) => {
  await signIn(page, "clave equivocada");
  await expect(page.getByRole("alert")).toContainText("no coinciden");
  await expect(page).toHaveURL(/\/admin\/ingresar$/);
});

test("the admin signs in, sees the products and signs out", async ({
  page,
}) => {
  await signIn(page, "clave-solo-de-e2e");
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(12);

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/admin\/ingresar$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/ingresar$/);
});
