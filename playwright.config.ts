import { defineConfig, devices } from "@playwright/test";

const PORT = 3520;
const APP_URL = process.env.APP_URL ?? `http://localhost:${PORT}`;

const CHANGES_DATA = /@cambia/;

export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  // Sólo Linux tiene línea base visual versionada: en cualquier otra
  // plataforma esto avisa que la comparación es informativa.
  globalSetup: "./tests/support/visual-baseline-global-setup.ts",
  // El Stop gate no compara las capturas propias: cada historia con UI las
  // cambia, y las revisa una persona en el job visual del PR.
  ignoreSnapshots: !!process.env.FABRICA_IGNORE_SNAPSHOTS,
  // Los tests que cambian el catálogo corren al final, aunque otro falle: así
  // no mueven las listas que los demás capturan. Sin nombre de proyecto en la
  // ruta, cada captura conserva su nombre.
  projects: [
    { name: "mira", grepInvert: CHANGES_DATA, teardown: "cambia" },
    // De uno en uno: el contacto es el mismo para todos los tests.
    { name: "cambia", grep: CHANGES_DATA, workers: 1 },
  ],
  snapshotPathTemplate:
    "{testDir}/{testFilePath}-snapshots/{arg}-{platform}{ext}",
  use: { ...devices["Desktop Chrome"], baseURL: APP_URL },
  // Con APP_URL se prueba un sitio ya publicado: no hay servidor que levantar.
  webServer: process.env.APP_URL
    ? undefined
    : {
        // Los mismos valores que factory.json → commands.dev y appUrl. La base
        // de datos va aparte, para no tocar la de desarrollo.
        command: "npm run dev",
        url: APP_URL,
        env: { SARAY_STATE: ".wrangler/e2e", SARAY_E2E: "1" },
        // Off a propósito: un servidor ajeno en el puerto haría que la suite
        // compare contra otra app. Para reusar el tuyo: FABRICA_REUSE_SERVER=1.
        reuseExistingServer: !!process.env.FABRICA_REUSE_SERVER,
        timeout: 120_000,
      },
});
