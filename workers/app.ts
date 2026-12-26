import { createRequestHandler } from "react-router";

declare module "react-router" {
  interface AppLoadContext {
    env: Env;
  }
}

const handleRequest = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  fetch(request, env) {
    return handleRequest(request, { env });
  },
} satisfies ExportedHandler<Env>;
