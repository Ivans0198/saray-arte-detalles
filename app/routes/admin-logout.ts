import { redirect } from "react-router";
import type { Route } from "./+types/admin-logout";
import { endSession } from "../lib/auth.server";

export function loader() {
  return redirect("/admin");
}

export function action({ request, context }: Route.ActionArgs) {
  return endSession(context.env, request);
}
