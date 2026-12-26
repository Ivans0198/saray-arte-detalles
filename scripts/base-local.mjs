import { spawnSync } from "node:child_process";

/** Dónde vive la base local. Los e2e usan otra carpeta. */
export const STATE = process.env.SARAY_STATE ?? ".wrangler/state";

/** Corre `wrangler d1` contra la base local y falla si wrangler falla. */
export function d1(...args) {
  const result = spawnSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "d1",
      ...args,
      "--local",
      "--persist-to",
      STATE,
    ],
    { encoding: "utf8", env: { ...process.env, CI: "1" } },
  );
  if (result.status !== 0) {
    throw new Error(
      `wrangler d1 ${args[0]} falló:\n${result.stdout}${result.stderr}`,
    );
  }
}
