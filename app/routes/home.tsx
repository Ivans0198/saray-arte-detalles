import "../styles/home.css";
import type { Route } from "./+types/home";
import { HomeCategories, TopProducts } from "../components/home-products";
import {
  About,
  Advantages,
  ContactSection,
  HowToBuy,
} from "../components/home-story";
import { Welcome } from "../components/home-welcome";
import { getContact } from "../lib/contact.server";
import { getHighlights } from "../lib/highlights.server";
import { getHomeCategories } from "../lib/home-categories.server";
import { getStoreTexts } from "../lib/store-texts.server";

export function meta() {
  return [
    { title: "Saray Arte & Detalles · Artesanías colombianas" },
    {
      name: "description",
      content:
        "Artesanías y recuerdos de Medellín y Antioquia, pintados a mano.",
    },
  ];
}

export async function loader({ context }: Route.LoaderArgs) {
  const db = context.env.DB;
  const [texts, highlights, categories, contact] = await Promise.all([
    getStoreTexts(db),
    getHighlights(db),
    getHomeCategories(db),
    getContact(db),
  ]);
  return { texts, highlights, categories, contact };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { texts, highlights, categories, contact } = loaderData;
  const isOpen = contact.whatsapp !== null;
  return (
    <>
      <Welcome
        texts={texts}
        weekly={highlights.weekly}
        whatsapp={contact.whatsapp}
      />
      <Advantages isOpen={isOpen} />
      <HomeCategories categories={categories} />
      <TopProducts products={highlights.top} />
      {isOpen && <HowToBuy />}
      <About texts={texts} />
      <ContactSection contact={contact} />
    </>
  );
}
