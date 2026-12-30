import type { ShouldRevalidateFunctionArgs } from "react-router";
import type { Route } from "./+types/admin-layout";
import { requireAdmin } from "../lib/auth.server";
import { countUnread } from "../lib/messages.server";
import { UNAVAILABLE } from "../lib/send-or-fail";

/** Lo que muestra el menú del panel. No tiene pantalla. */
export async function loader({ request, context }: Route.LoaderArgs) {
  await requireAdmin(context.env, request);
  return { unread: await countUnread(context.env.DB) };
}

/**
 * Se vuelve a contar al cambiar de pantalla y después de guardar. No al buscar
 * en la lista de productos, ni sin conexión: la pantalla se perdería.
 */
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  actionStatus,
}: ShouldRevalidateFunctionArgs): boolean {
  if (actionStatus === UNAVAILABLE) return false;
  return formMethod === "POST" || currentUrl.pathname !== nextUrl.pathname;
}
