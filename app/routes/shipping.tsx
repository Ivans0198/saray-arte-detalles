import { data } from "react-router";
import type { Route } from "./+types/shipping";
import { Paragraphs } from "../components/paragraphs";
import { getStoreTexts } from "../lib/store-texts.server";

export function meta() {
  return [{ title: "Envíos y cambios · Saray Arte & Detalles" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const { shippingBody } = await getStoreTexts(context.env.DB);
  // Sin texto no hay página: tampoco un enlace que lleve a ella.
  if (shippingBody === "") throw data(null, { status: 404 });
  return { shippingBody };
}

export default function Shipping({ loaderData }: Route.ComponentProps) {
  return (
    <section className="container">
      <h1>Envíos y cambios</h1>
      <Paragraphs text={loaderData.shippingBody} />
    </section>
  );
}
