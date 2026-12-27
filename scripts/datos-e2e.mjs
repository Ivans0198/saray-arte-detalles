// Datos ficticios, solo en la base de los e2e: productos, cuentas y enlaces.
import { adminLinkStatements } from "../app/lib/admin-link.js";
import { hashPassword } from "../app/lib/password.js";
import { d1, putPhoto } from "./base-local.mjs";

const PASSWORD = "clave-solo-de-e2e";
const TOKEN_LENGTH = 64;
const LONG_AGO = new Date("2020-01-01T00:00:00Z");

// Cada test que cambia una cuenta usa la suya, para correr en paralelo.
const ACTIVE_ACCOUNTS = [
  "admin@example.test",
  "recuperar@example.test",
  "cambiar@example.test",
  "aviso-mobile@example.test",
  "aviso-tablet@example.test",
  "aviso-desktop@example.test",
];

function links() {
  const now = new Date();
  return [
    { email: "activar@example.test", letter: "a", createdAt: now },
    { email: "recuperar@example.test", letter: "b", createdAt: now },
    { email: "mirar@example.test", letter: "c", createdAt: now },
    { email: "vencido@example.test", letter: "d", createdAt: LONG_AGO },
    { email: "sin-js@example.test", letter: "e", createdAt: now },
    { email: "recorrido@example.test", letter: "f", createdAt: now },
  ];
}

export async function loadE2eData() {
  d1("execute", "saray", "--file", "tests/support/datos-e2e.sql");
  putPhoto("prueba.jpg", "public/fotos/iman-chiva.jpg", "image/jpeg");

  const hash = await hashPassword(PASSWORD);
  const accounts = ACTIVE_ACCOUNTS.map(
    (email) =>
      `INSERT INTO admins (email, password_hash) VALUES ('${email}', '${hash}')`,
  );
  const activations = await Promise.all(
    links().map(({ email, letter, createdAt }) =>
      adminLinkStatements(email, letter.repeat(TOKEN_LENGTH), createdAt),
    ),
  );
  const statements = [...accounts, ...activations.flat()];
  d1("execute", "saray", "--command", statements.join(";\n"));
}
