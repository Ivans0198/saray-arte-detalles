import "../styles/delete-product.css";
import "../styles/messages.css";
import { useEffect, useState } from "react";
import {
  Link,
  type ShouldRevalidateFunctionArgs,
  data,
  isRouteErrorResponse,
  redirect,
  useFetcher,
} from "react-router";
import type { Route } from "./+types/admin-message";
import { AdminShell } from "../components/admin-shell";
import { AuthPage } from "../components/auth-page";
import { Modal, ModalActions } from "../components/modal";
import { WhatsappIcon } from "../components/whatsapp-icon";
import { requireAdmin } from "../lib/auth.server";
import { formatWhatsapp } from "../lib/contact-rules";
import { TOPIC_LABELS, replyUrl } from "../lib/message-rules";
import {
  type ReceivedMessage,
  deleteMessage,
  findMessage,
  markRead,
} from "../lib/messages.server";
import { UNAVAILABLE, sendOrFail } from "../lib/send-or-fail";

const LIST_PATH = "/admin/mensajes";

export function meta() {
  return [
    { title: "Mensaje · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

function readId(id: string): number {
  if (!/^\d{1,15}$/.test(id)) throw data(null, { status: 404 });
  return Number(id);
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  const message = await findMessage(context.env.DB, readId(params.id));
  if (message === null) throw data(null, { status: 404 });
  return { email, message };
}

/** Sin conexión no: pedir los datos fallaría y se perdería la pantalla. */
export function shouldRevalidate({
  actionStatus,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs): boolean {
  return actionStatus === UNAVAILABLE ? false : defaultShouldRevalidate;
}

type MessageAnswer = { kind: "read" } | { kind: "failed" };

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs): Promise<MessageAnswer> {
  await requireAdmin(context.env, request);
  const db = context.env.DB;
  const id = readId(params.id);
  const intent = (await request.formData()).get("intent");
  if (intent === "delete") {
    // Si ya lo borró otro dispositivo, el resultado es el mismo.
    await deleteMessage(db, id);
    throw redirect(LIST_PATH);
  }
  if (intent !== "read") throw data(null, { status: 400 });
  await markRead(db, id);
  return { kind: "read" };
}

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  return sendOrFail<MessageAnswer>(() => serverAction(), { kind: "failed" });
}

/**
 * Abrirlo lo marca como leído. Lo envía la pantalla y no el servidor al
 * mostrarla, porque el navegador puede pedir una dirección sin que se abra.
 */
function useMarkRead({ id, isRead }: ReceivedMessage) {
  const { submit } = useFetcher<MessageAnswer>();
  useEffect(() => {
    if (!isRead) void submit({ intent: "read" }, { method: "post" });
  }, [id, isRead, submit]);
}

function ReplyLink({ message }: { message: ReceivedMessage }) {
  const { replyKind, replyTo } = message;
  const isWhatsapp = replyKind === "whatsapp";
  return (
    <div className="message-reply">
      <p>
        {isWhatsapp ? "WhatsApp" : "Correo"}:{" "}
        <strong>{isWhatsapp ? formatWhatsapp(replyTo) : replyTo}</strong>
      </p>
      <a
        className={`button ${isWhatsapp ? "button-whatsapp" : "button-primary"}`}
        href={replyUrl(message)}
      >
        {isWhatsapp && <WhatsappIcon />}
        {isWhatsapp ? "Responder por WhatsApp" : "Responder por correo"}
      </a>
    </div>
  );
}

function DeleteMessage({ name }: { name: string }) {
  const { state, data: answer, submit } = useFetcher<MessageAnswer>();
  const [isAsking, setIsAsking] = useState(false);
  const isDeleting = state !== "idle";
  return (
    <div className="delete-product message-delete">
      {answer?.kind === "failed" && !isDeleting && (
        <p role="alert" className="field-error">
          Puede que el mensaje siga aquí. Revisa tu conexión y prueba de nuevo.
        </p>
      )}
      <button
        type="button"
        className="button delete-button"
        aria-disabled={isDeleting}
        onClick={() => {
          if (!isDeleting) setIsAsking(true);
        }}
      >
        {isDeleting ? "Eliminando…" : "Eliminar mensaje"}
      </button>
      {isAsking && (
        <Modal
          title={`¿Eliminar el mensaje de ${name}?`}
          onClose={() => setIsAsking(false)}
        >
          <p>
            Se borra para siempre, con su nombre y sus datos: no se puede
            deshacer.
          </p>
          <ModalActions>
            <button className="button button-outline">Cancelar</button>
            <button
              className="button button-primary"
              onClick={() =>
                void submit({ intent: "delete" }, { method: "post" })
              }
            >
              Eliminar
            </button>
          </ModalActions>
        </Modal>
      )}
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // Lo demás lo explica la pantalla de error general.
  if (!isRouteErrorResponse(error) || error.status !== 404) throw error;
  return (
    <AuthPage title="Este mensaje ya no existe">
      <p>Puede que se haya eliminado en otro dispositivo.</p>
      <Link to={LIST_PATH} className="button button-primary">
        Volver a los mensajes
      </Link>
    </AuthPage>
  );
}

export default function AdminMessage({ loaderData }: Route.ComponentProps) {
  const { email, message } = loaderData;
  const { name, topic, body, received } = message;
  useMarkRead(message);
  return (
    <AdminShell email={email}>
      <Link to={LIST_PATH} className="message-back">
        ← Mensajes
      </Link>
      <h1 className="message-title">{name}</h1>
      <p className="admin-lead">
        {TOPIC_LABELS[topic]} · <time>{received}</time>
      </p>
      <div className="message-card">
        <p className="message-body">{body}</p>
        <ReplyLink message={message} />
      </div>
      <DeleteMessage name={name} />
    </AdminShell>
  );
}
