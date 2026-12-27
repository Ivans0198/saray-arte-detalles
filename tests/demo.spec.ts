import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { expect, test } from "@playwright/test";

// La demo compilada, tal como la ve internet por el túnel: Cloudflare recibe
// https y se la entrega por http a este computador.
const HOST = "saray.example.test";
const PORT = "3521";
const URL_BASE = `http://localhost:${PORT}`;
const env = {
  ...process.env,
  DEMO_HOST: HOST,
  // Su propia base: dos servidores sobre la misma se bloquean a veces.
  SARAY_STATE: ".wrangler/e2e-demo",
  SARAY_E2E: "1",
};
const ATTEMPTS_PER_MINUTE = 5;

test.describe.configure({ mode: "serial" });
let server: ChildProcess;

test.beforeAll(async ({ request }) => {
  test.setTimeout(90_000);
  execFileSync("npm", ["run", "db:local"], { env, stdio: "ignore" });
  execFileSync("npm", ["run", "build"], { env, stdio: "ignore" });
  server = spawn(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "preview",
      "--port",
      PORT,
      "--strictPort",
    ],
    { env, stdio: "ignore" },
  );
  await expect
    .poll(
      () =>
        request.get(URL_BASE).then(
          (r) => r.status(),
          () => 0,
        ),
      {
        timeout: 30_000,
      },
    )
    .toBe(200);
});
test.afterAll(() => {
  server?.kill();
});

test("the admin signs in through the public domain", async ({ request }) => {
  const response = await request.post(`${URL_BASE}/admin/ingresar`, {
    headers: { Host: HOST, Origin: `https://${HOST}` },
    form: { email: "admin@example.test", password: "clave-solo-de-e2e" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  expect(response.headers()["set-cookie"]).toContain("Secure");
});

test("a form sent from another site is refused", async ({ request }) => {
  const response = await request.post(`${URL_BASE}/admin/ingresar`, {
    headers: { Host: HOST, Origin: "https://malo.example.test" },
    form: { email: "admin@example.test", password: "clave-solo-de-e2e" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(400);
});

for (const path of [
  "/cdn-cgi/local/explorer/api/d1/database",
  "/cdn-cgi/explorer/api/d1/database",
  "/cdn-cgi/local/scheduled",
  "/cdn-cgi/local/r2/s3/saray-fotos",
]) {
  test(`the local tools stay private: ${path}`, async ({ request }) => {
    for (const Host of [HOST, `localhost:${PORT}`]) {
      const response = await request.get(URL_BASE + path, {
        headers: { Host },
      });
      expect(response.status()).toBe(404);
    }
  });
}

test("too many wrong passwords from one address are cut off", async ({
  request,
}) => {
  const attempt = (ip: string) =>
    request.post(`${URL_BASE}/admin/ingresar`, {
      headers: {
        Host: HOST,
        Origin: `https://${HOST}`,
        "CF-Connecting-IP": ip,
      },
      form: { email: "admin@example.test", password: "clave equivocada" },
      maxRedirects: 0,
    });

  const statuses = [];
  // La cuenta empieza de cero cada minuto: con el doble más uno, aunque cambie
  // el minuto a mitad del test, en alguno de los dos se pasa del límite.
  for (let i = 0; i < ATTEMPTS_PER_MINUTE * 2 + 1; i++)
    statuses.push((await attempt("203.0.113.7")).status());
  expect(statuses[0]).toBe(401);
  expect(statuses).toContain(429);
  // Otra dirección no queda bloqueada por la primera.
  expect((await attempt("203.0.113.8")).status()).toBe(401);
});
