// Deja la base local lista: secreto de sesión, migraciones y, solo la primera
// vez, los productos de ejemplo. Repetirlo no pisa lo que se haya editado.
import { randomBytes } from "node:crypto";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { saveAdmin } from "./admin.mjs";
import { STATE, d1, putPhoto } from "./base-local.mjs";

const isE2e = process.env.SARAY_E2E === "1";

if (!existsSync(".dev.vars")) {
  writeFileSync(
    ".dev.vars",
    `SESSION_SECRET=${randomBytes(32).toString("hex")}\n`,
    { mode: 0o600 },
  );
}

// Los e2e siempre parten de los mismos datos.
if (isE2e) rmSync(".wrangler/e2e", { recursive: true, force: true });

const isNew = !existsSync(STATE);
d1("migrations", "apply", "saray");
if (isNew) d1("execute", "saray", "--file", "seeds/ejemplo.sql");

// Cuenta y productos ficticios, solo en la base de los e2e.
if (isE2e) {
  d1("execute", "saray", "--file", "tests/support/datos-e2e.sql");
  putPhoto("prueba.jpg", "public/fotos/iman-chiva.jpg", "image/jpeg");
  await saveAdmin("admin@example.test", "clave-solo-de-e2e");
}

console.log(`Base local lista en ${STATE}`);
