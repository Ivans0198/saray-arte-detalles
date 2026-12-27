// Deja la base local lista: secreto de sesión, migraciones y, solo la primera
// vez, los productos de ejemplo. Repetirlo no pisa lo que se haya editado.
import { randomBytes } from "node:crypto";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { STATE, d1 } from "./base-local.mjs";
import { loadE2eData } from "./datos-e2e.mjs";

const isE2e = process.env.SARAY_E2E === "1";

if (!existsSync(".dev.vars")) {
  writeFileSync(
    ".dev.vars",
    `SESSION_SECRET=${randomBytes(32).toString("hex")}\n`,
    { mode: 0o600 },
  );
}

// Los e2e siempre parten de los mismos datos.
if (isE2e) {
  // Se va a borrar: nunca la base de desarrollo.
  if (!STATE.startsWith(".wrangler/e2e")) {
    throw new Error(`SARAY_E2E borra la base, y ${STATE} no es de los e2e`);
  }
  rmSync(STATE, { recursive: true, force: true });
}

const isNew = !existsSync(STATE);
d1("migrations", "apply", "saray");
if (isNew) d1("execute", "saray", "--file", "seeds/ejemplo.sql");

if (isE2e) await loadE2eData();

console.log(`Base local lista en ${STATE}`);
