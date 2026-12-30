import "../styles/home.css";
import { type ShouldRevalidateFunctionArgs, data } from "react-router";
import type { Route } from "./+types/home";
import { ContactForm } from "../components/contact-form";
import { HomeCategories, TopProducts } from "../components/home-products";
import {
  About,
  Advantages,
  ContactSection,
  HowToBuy,
} from "../components/home-story";
import { Welcome } from "../components/home-welcome";
import { hasTooManyMessages } from "../lib/auth.server";
import { getContact } from "../lib/contact.server";
import { getHighlights } from "../lib/highlights.server";
import { getHomeCategories } from "../lib/home-categories.server";
import {
  type MessageResult,
  readMessageInput,
  validateMessage,
} from "../lib/message-rules";
import { saveMessage } from "../lib/messages.server";
import { UNAVAILABLE, sendOrFail } from "../lib/send-or-fail";
import { getStoreTexts } from "../lib/store-texts.server";

/** Así son los que pone el formulario. Otro valor no se guarda. */
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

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
  const submissionId = crypto.randomUUID();
  return { texts, highlights, categories, contact, submissionId };
}

/** Sin conexión no: pedir los datos fallaría y se perdería lo escrito. */
export function shouldRevalidate({
  actionStatus,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs): boolean {
  return actionStatus === UNAVAILABLE ? false : defaultShouldRevalidate;
}

function answer(status: number, result: MessageResult) {
  return data(result, { status });
}

/** Recibe un mensaje de contacto. */
export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context;
  const form = await request.formData();
  const input = readMessageInput(form);
  const checked = validateMessage(input);
  if (!checked.ok) {
    return answer(400, { kind: "invalid", errors: checked.errors, input });
  }
  if (await hasTooManyMessages(env, request)) {
    return answer(429, { kind: "limited", input });
  }
  const sentId = String(form.get("submissionId"));
  const submissionId = UUID.test(sentId) ? sentId : crypto.randomUUID();
  try {
    await saveMessage(env.DB, checked.message, submissionId);
  } catch (error) {
    console.error("No se guardó un mensaje de contacto", error);
    return answer(UNAVAILABLE, { kind: "failed", input });
  }
  return answer(200, { kind: "sent" });
}

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  return sendOrFail<MessageResult>(() => serverAction(), { kind: "failed" });
}

export default function Home({ loaderData, actionData }: Route.ComponentProps) {
  const { texts, highlights, categories, contact, submissionId } = loaderData;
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
      <ContactSection contact={contact}>
        <ContactForm
          submissionId={submissionId}
          answered={actionData}
          whatsapp={contact.whatsapp}
        />
      </ContactSection>
    </>
  );
}
