import { data } from "react-router";
import { clearDraft, saveDraft, takeDraft } from "./product-draft";
import type { ProductErrors, ProductInput } from "./product-rules";

/** Por qué no se guardó un producto. Si se guarda, se vuelve a la lista. */
export type ProductProblem =
  | { kind: "invalid"; errors: ProductErrors; input: ProductInput }
  | { kind: "stale"; version: number; input: ProductInput }
  | { kind: "failed" };

const LOGIN_PATH = "/admin/ingresar";
const UNAVAILABLE = 503;

export function reject(status: number, problem: ProductProblem) {
  return data(problem, { status });
}

function isLoginRedirect(thrown: unknown): boolean {
  return (
    thrown instanceof Response &&
    !!thrown.headers.get("Location")?.startsWith(LOGIN_PATH)
  );
}

async function textFields(request: Request) {
  const form = await request.clone().formData();
  return Object.fromEntries(
    [...form].filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

/**
 * Envía el formulario desde el navegador. Si la sesión venció, lo escrito queda
 * guardado para después de ingresar. Si no hay conexión, la pantalla lo dice en
 * vez de perderse.
 */
export async function submitKeepingDraft(
  request: Request,
  send: () => Promise<ProductProblem>,
) {
  const path = new URL(request.url).pathname;
  saveDraft(sessionStorage, path, await textFields(request));
  try {
    const problem = await send();
    clearDraft(sessionStorage, path);
    return problem;
  } catch (thrown) {
    if (!isLoginRedirect(thrown)) clearDraft(sessionStorage, path);
    // fetch falla con TypeError cuando la petición no llega.
    if (thrown instanceof TypeError) {
      return reject(UNAVAILABLE, { kind: "failed" });
    }
    throw thrown;
  }
}

/** Los datos del servidor, con el borrador de esta pantalla si quedó uno. */
export async function loadWithDraft<T>(
  request: Request,
  load: () => Promise<T>,
) {
  const saved = await load();
  const draft = takeDraft(sessionStorage, new URL(request.url).pathname);
  return { ...saved, draft };
}
