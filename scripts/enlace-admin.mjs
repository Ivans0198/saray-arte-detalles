// Muestra un enlace para que la administradora active o recupere su cuenta.
//   npm run admin:enlace -- <correo>            en la base local
//   npm run admin:enlace -- <correo> --remoto   en la tienda publicada
import { adminLinkStatements, newLinkToken } from "../app/lib/admin-link.js";
import { d1, d1Remote } from "./base-local.mjs";

const LOCAL_URL = "http://localhost:3520";
const PUBLISHED_URL = "https://saray.pacificode.app";

const args = process.argv.slice(2);
const isRemote = args.includes("--remoto");
const [email, ...rest] = args.filter((arg) => arg !== "--remoto");

try {
  if (!email || rest.length > 0) {
    throw new Error("Uso: npm run admin:enlace -- <correo> [--remoto]");
  }
  const token = newLinkToken();
  const statements = await adminLinkStatements(email, token, new Date());
  const execute = isRemote ? d1Remote : d1;
  execute("execute", "saray", "--yes", "--command", statements.join(";\n"));
  const url = isRemote ? PUBLISHED_URL : LOCAL_URL;
  console.log(`Enlace para ${email}. Sirve una sola vez y vence en 24 horas:`);
  console.log(`${url}/admin/activar/${token}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
