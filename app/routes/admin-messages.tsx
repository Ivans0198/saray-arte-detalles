import "../styles/messages.css";
import { Link } from "react-router";
import type { Route } from "./+types/admin-messages";
import { AdminShell } from "../components/admin-shell";
import { Pagination } from "../components/pagination";
import { requireAdmin } from "../lib/auth.server";
import { TOPIC_LABELS } from "../lib/message-rules";
import { type MessageSummary, listMessages } from "../lib/messages.server";

const LIST_PATH = "/admin/mensajes";

export function meta() {
  return [
    { title: "Mensajes · Panel de Saray" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { email } = await requireAdmin(context.env, request);
  const page = new URL(request.url).searchParams.get("pagina") ?? "";
  const wanted = /^\d{1,6}$/.test(page) ? Number(page) : 1;
  return { email, ...(await listMessages(context.env.DB, wanted)) };
}

function MessageRow({ message }: { message: MessageSummary }) {
  const { id, name, topic, snippet, received, isRead } = message;
  return (
    <li className={isRead ? undefined : "is-unread"}>
      <Link to={`${LIST_PATH}/${id}`}>
        <span className="message-name">{name}</span>
        {!isRead && <span className="message-new">Sin leer</span>}
        <span className="message-about">
          {TOPIC_LABELS[topic]} · <time>{received}</time>
        </span>
        <span className="message-snippet">{snippet}</span>
      </Link>
    </li>
  );
}

export default function AdminMessages({ loaderData }: Route.ComponentProps) {
  const { email, messages, total, page, pageCount } = loaderData;
  return (
    <AdminShell email={email}>
      <h1>Mensajes</h1>
      <p className="admin-lead">Lo que escriben desde la portada.</p>
      {total === 0 ? (
        <div className="empty message-empty">
          <p>
            Todavía no hay mensajes. Aquí llega lo que escriban tus clientes.
          </p>
          <Link to="/#contacto" className="button button-outline">
            Ver el formulario en la tienda
          </Link>
        </div>
      ) : (
        <ul className="message-list">
          {messages.map((message) => (
            <MessageRow key={message.id} message={message} />
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        pathTo={(number) =>
          number === 1 ? LIST_PATH : `${LIST_PATH}?pagina=${number}`
        }
      />
    </AdminShell>
  );
}
