import type { Route } from "./+types/media";
import { servePhoto } from "../lib/media.server";

export function loader({ params, context }: Route.LoaderArgs) {
  return servePhoto(context.env.FOTOS, params.key);
}
