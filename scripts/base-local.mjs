import { spawnSync } from "node:child_process";

/** Dónde vive la base local. Los e2e usan otra carpeta. */
export const STATE = process.env.SARAY_STATE ?? ".wrangler/state";

/** Corre wrangler sin preguntas y falla si wrangler falla. */
function wrangler(...args) {
  const result = spawnSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", ...args],
    { encoding: "utf8", env: { ...process.env, CI: "1" } },
  );
  if (result.status !== 0) {
    throw new Error(
      `wrangler ${args.slice(0, 2).join(" ")} falló:\n${result.stdout}${result.stderr}`,
    );
  }
}

function wranglerLocal(...args) {
  wrangler(...args, "--local", "--persist-to", STATE);
}

/** Corre `wrangler d1` contra la base publicada. */
export function d1Remote(...args) {
  wrangler("d1", ...args, "--remote");
}

/** Corre `wrangler d1` contra la base local. */
export function d1(...args) {
  wranglerLocal("d1", ...args);
}

/** Guarda un archivo en el almacén local de fotos. */
export function putPhoto(key, file, contentType) {
  wranglerLocal(
    "r2",
    "object",
    "put",
    `saray-fotos/${key}`,
    "--file",
    file,
    "--content-type",
    contentType,
  );
}
