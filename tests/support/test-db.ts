import { readFileSync, readdirSync } from "node:fs";
import { getPlatformProxy } from "wrangler";

/** Corre un archivo SQL sentencia por sentencia, en un solo lote. */
export async function runSqlFile(db: D1Database, path: string): Promise<void> {
  const statements = readFileSync(path, "utf8")
    .replace(/^--.*$/gm, "")
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
  await db.batch(statements.map((sql) => db.prepare(sql)));
}

/** Una base D1 real, en memoria y sin tablas. */
export async function createEmptyDb(): Promise<{
  db: D1Database;
  dispose: () => Promise<void>;
}> {
  const { env, dispose } = await getPlatformProxy<{ DB: D1Database }>({
    persist: false,
  });
  return { db: env.DB, dispose };
}

/** Una base D1 real, en memoria, con todas las migraciones aplicadas. */
export async function createTestDb(): Promise<{
  db: D1Database;
  dispose: () => Promise<void>;
}> {
  const { db, dispose } = await createEmptyDb();
  for (const file of readdirSync("migrations").sort()) {
    await runSqlFile(db, `migrations/${file}`);
  }
  return { db, dispose };
}
