import { readFileSync, readdirSync } from "node:fs";
import { getPlatformProxy } from "wrangler";

/** Una base D1 real, en memoria, con todas las migraciones aplicadas. */
export async function createTestDb(): Promise<{
  db: D1Database;
  dispose: () => Promise<void>;
}> {
  const { env, dispose } = await getPlatformProxy<{ DB: D1Database }>({
    persist: false,
  });
  for (const file of readdirSync("migrations").sort()) {
    const statements = readFileSync(`migrations/${file}`, "utf8")
      .replace(/^--.*$/gm, "")
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    await env.DB.batch(statements.map((sql) => env.DB.prepare(sql)));
  }
  return { db: env.DB, dispose };
}
