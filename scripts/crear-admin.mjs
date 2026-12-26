// Crea la cuenta de la administradora en la base local, o le cambia la clave.
// La contraseña se pide aquí, para que no quede en el historial de la terminal.
import { createInterface } from "node:readline/promises";
import { saveAdmin } from "./admin.mjs";

const prompt = createInterface({
  input: process.stdin,
  output: process.stdout,
});
// Con question() se pierden las líneas que llegan juntas, como en un pipe.
const lines = prompt[Symbol.asyncIterator]();

async function ask(question) {
  process.stdout.write(question);
  return (await lines.next()).value ?? "";
}

const email = await ask("Correo: ");
const password = await ask("Contraseña (12 caracteres o más): ");
prompt.close();

try {
  console.log(`Listo: ${await saveAdmin(email, password)} ya puede ingresar.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
