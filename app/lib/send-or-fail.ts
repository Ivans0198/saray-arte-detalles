import { data, isRouteErrorResponse } from "react-router";

/** El envío no llegó, o el servidor falló: no hay nada nuevo que pedir. */
export const UNAVAILABLE = 503;

function isAnswer(thrown: unknown): boolean {
  return (
    thrown instanceof Response ||
    (isRouteErrorResponse(thrown) && thrown.status === 404)
  );
}

/**
 * Envía un formulario del panel. Si no hay conexión o el servidor falla,
 * devuelve `failure` para que la pantalla lo diga en vez de perderse.
 */
export async function sendOrFail<T>(
  send: () => Promise<T>,
  failure: T,
): Promise<T | ReturnType<typeof data<T>>> {
  try {
    return await send();
  } catch (thrown) {
    // Una redirección o un producto que ya no existe son respuestas.
    if (isAnswer(thrown)) throw thrown;
    console.error("No se completó el envío", thrown);
    return data(failure, { status: UNAVAILABLE });
  }
}
