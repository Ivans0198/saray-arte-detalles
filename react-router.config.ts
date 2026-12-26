import type { Config } from "@react-router/dev/config";

// El túnel recibe https y entrega http: sin esto, React Router toma los
// formularios del dominio público como enviados desde otro sitio.
const demoHost = process.env.DEMO_HOST;

export default {
  ssr: true,
  allowedActionOrigins: demoHost ? [demoHost] : [],
  future: { v8_viteEnvironmentApi: true },
} satisfies Config;
