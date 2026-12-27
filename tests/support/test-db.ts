import { readFileSync, readdirSync } from "node:fs";
import { getPlatformProxy } from "wrangler";

interface TestStorage {
  db: D1Database;
  photos: R2Bucket;
  dispose: () => Promise<void>;
}

/** Corre un archivo SQL sentencia por sentencia, en un solo lote. */
export async function runSqlFile(db: D1Database, path: string): Promise<void> {
  const statements = readFileSync(path, "utf8")
    .replace(/^--.*$/gm, "")
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
  await db.batch(statements.map((sql) => db.prepare(sql)));
}

/** Una base D1 real, en memoria y sin tablas, con su bucket de fotos vacío. */
export async function createEmptyDb(): Promise<TestStorage> {
  const { env, dispose } = await getPlatformProxy<{
    DB: D1Database;
    FOTOS: R2Bucket;
  }>({
    persist: false,
  });
  return { db: env.DB, photos: env.FOTOS, dispose };
}

/** Una base D1 real, en memoria, con todas las migraciones aplicadas. */
export async function createTestDb(): Promise<TestStorage> {
  const storage = await createEmptyDb();
  for (const file of readdirSync("migrations").sort()) {
    await runSqlFile(storage.db, `migrations/${file}`);
  }
  return storage;
}
