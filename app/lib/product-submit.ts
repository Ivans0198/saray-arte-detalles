import { data } from "react-router";
import { type Draft, clearDraft, saveDraft, takeDraft } from "./product-draft";
import type { ProductErrors, ProductInput } from "./product-rules";
import { sendOrFail } from "./send-or-fail";

/** Por qué no se guardó un producto. Si se guarda, se vuelve a la lista. */
export type ProductProblem =
  | { kind: "invalid"; errors: ProductErrors; input: ProductInput }
  | { kind: "stale"; version: number; input: ProductInput }
  | { kind: "failed" };

const LOGIN_PATH = "/admin/ingresar";

type Rejection = ReturnType<typeof data<ProductProblem>>;

export function reject(status: number, problem: ProductProblem): Rejection {
  return data(problem, { status });
}

function isLoginRedirect(thrown: unknown): boolean {
  return (
    thrown instanceof Response &&
    !!thrown.headers.get("Location")?.startsWith(LOGIN_PATH)
  );
}

async function textFields(request: Request): Promise<Draft> {
  const form = await request.clone().formData();
  return Object.fromEntries(
    [...form].filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

/**
 * Envía el formulario desde el navegador. Si la sesión venció, lo escrito queda
 * guardado para después de ingresar. Si no hay conexión o el servidor falla,
 * devuelve `failure`: el formulario sigue ahí y lo dice.
 */
export async function sendKeepingDraft<T>(
  request: Request,
  send: () => Promise<T>,
  failure: T,
): Promise<T | ReturnType<typeof data<T>>> {
  const path = new URL(request.url).pathname;
  saveDraft(sessionStorage, path, await textFields(request));
  try {
    const answer = await sendOrFail(send, failure);
    clearDraft(sessionStorage, path);
    return answer;
  } catch (thrown) {
    if (!isLoginRedirect(thrown)) clearDraft(sessionStorage, path);
    throw thrown;
  }
}

/** Envía un producto, o dice por qué no se guardó. */
export function submitKeepingDraft<T>(
  request: Request,
  send: () => Promise<T>,
): Promise<T | ProductProblem | ReturnType<typeof data<T | ProductProblem>>> {
  return sendKeepingDraft<T | ProductProblem>(request, send, {
    kind: "failed",
  });
}

/** Los datos del servidor, con el borrador de esta pantalla si quedó uno. */
export async function loadWithDraft<T>(
  request: Request,
  load: () => Promise<T>,
): Promise<T & { draft: Draft | null }> {
  const saved = await load();
  const draft = takeDraft(sessionStorage, new URL(request.url).pathname);
  return { ...saved, draft };
}
