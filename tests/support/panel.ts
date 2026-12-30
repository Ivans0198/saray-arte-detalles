import { randomInt } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { type Page, expect } from "@playwright/test";

export const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

const E2E_EMAIL = "admin@example.test";
const E2E_PASSWORD = "clave-solo-de-e2e";
const MAX_DIFF_PIXELS = 20;

/** Una IP distinta por sesión: el límite de intentos es por IP. */
export function randomIpHeader(): Record<string, string> {
  return {
    "CF-Connecting-IP": `198.18.${randomInt(256)}.${randomInt(256)}`,
  };
}

/** Entra al panel sin pasar por la pantalla de ingreso, que tiene sus tests. */
export async function signIn(
  page: Page,
  { email = E2E_EMAIL, password = E2E_PASSWORD } = {},
): Promise<void> {
  const response = await page.request.post("/admin/ingresar", {
    form: { email, password },
    headers: randomIpHeader(),
    maxRedirects: 0,
  });
  expect(response.status(), "no se pudo iniciar sesión").toBe(302);
}

/** Lo que React guarda en el documento, visto por dentro. */
interface ReactRoot {
  stateNode?: { current?: { memoizedState?: { isDehydrated?: boolean } } };
}

/**
 * Espera a que React termine de activar la página: antes, un clic se pierde.
 * React marca los elementos mientras la activa, así que eso no alcanza.
 */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const root = Object.entries(document).find(([key]) =>
      key.startsWith("__reactContainer"),
    )?.[1] as ReactRoot | undefined;
    return root?.stateNode?.current?.memoizedState?.isDehydrated === false;
  });
}

/** Cambia la cantidad del producto y comprueba que el clic contó. */
export async function addUnits(page: Page, quantity: number): Promise<void> {
  const units = page.locator(".add-to-order .quantity output");
  for (let count = 2; count <= quantity; count++) {
    await page.getByRole("button", { name: "Agregar uno" }).click();
    await expect(units).toHaveText(String(count));
  }
}

/**
 * Espera a que el panel termine de guardar: el aviso de que quedó guardado sale
 * un momento antes, con los botones todavía ocupados.
 */
export async function waitForSaved(page: Page): Promise<void> {
  await expect(page.getByText(/^(Guardando|Ocultando)…$/)).toHaveCount(0);
}

/**
 * Corta la conexión cuando la página terminó de cargar: React Router todavía
 * pide la lista de rutas después de pintarla.
 */
export async function goOffline(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.context().setOffline(true);
}

/**
 * Captura un diálogo con el principio de la página detrás. Pulsar el botón que
 * lo abre desplaza la página, y no siempre hasta el mismo punto.
 */
export async function expectDialogScreen(
  page: Page,
  name: string,
): Promise<void> {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expectScreen(page, name, { fullPage: false });
}

/**
 * Captura la página completa, o solo lo que cabe en la pantalla. Es blanda: una
 * diferencia no tapa a las demás.
 */
export async function expectScreen(
  page: Page,
  name: string,
  { fullPage = true } = {},
): Promise<void> {
  // El ratón sigue donde fue el último clic: resaltaría lo que quede debajo.
  await page.mouse.move(0, 0);
  await page.evaluate(async (isFullPage) => {
    const images = Array.from(document.images);
    for (const image of images) image.loading = "eager";
    await Promise.all(
      images.map((image) => image.decode().catch(() => undefined)),
    );
    await document.fonts.ready;
    // Una lista medida antes de llegar la fuente deja su texto un píxel corrido.
    for (const select of document.querySelectorAll("select")) {
      select.style.display = "none";
      select.getBoundingClientRect();
      select.style.display = "";
    }
    // Siempre desde el mismo punto: la captura cambia con el desplazamiento, y
    // al final de la página la barra de guardar no tapa nada.
    if (isFullPage) {
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
    }
  }, fullPage);
  await expect.soft(page).toHaveScreenshot(`${name}.png`, {
    animations: "disabled",
    caret: "hide",
    fullPage,
    maxDiffPixels: MAX_DIFF_PIXELS,
  });
}

export async function expectNoOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow, "la página se desplaza a los lados").toBeLessThanOrEqual(0);
}

export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}
