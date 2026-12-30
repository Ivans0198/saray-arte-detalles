import "../styles/contact-form.css";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useFetcher } from "react-router";
import {
  AGREED,
  EMPTY_MESSAGE_INPUT,
  MAX_BODY_LENGTH,
  MAX_SENDER_LENGTH,
  type MessageErrors,
  type MessageInput,
  type MessageResult,
  TOPICS,
  TOPIC_LABELS,
} from "../lib/message-rules";
import { GREETING, whatsappUrl } from "../lib/order-message";
import { useFocusFirstError } from "../lib/use-focus-first-error";
import { FormField } from "./form-field";

interface ContactFormProps {
  /** Reconoce este formulario: enviado dos veces, el mensaje llega una. */
  submissionId: string;
  /** La respuesta cuando se envió sin JavaScript. */
  answered: MessageResult | undefined;
  whatsapp: string | null;
}

/** Toma el foco al salir: el botón que lo tenía se desactivó o ya no está. */
function Announcement({
  role,
  className,
  children,
}: {
  role: "status" | "alert";
  className: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []);
  return (
    <div ref={box} role={role} tabIndex={-1} className={className}>
      {children}
    </div>
  );
}

function Problem({
  kind,
  whatsapp,
}: {
  kind: "limited" | "failed";
  whatsapp: string | null;
}) {
  return (
    <Announcement role="alert" className="form-error">
      <p>
        {kind === "failed"
          ? "Tu mensaje no llegó. Revisa tu conexión y vuelve a enviarlo."
          : "Llegaron muchos mensajes seguidos desde tu conexión. Espera un minuto y vuelve a enviarlo."}
      </p>
      {whatsapp !== null && (
        <a href={whatsappUrl(whatsapp, GREETING)}>
          También puedes escribirnos por WhatsApp
        </a>
      )}
    </Announcement>
  );
}

function Sent({ onAnother }: { onAnother: () => void }) {
  return (
    <Announcement role="status" className="message-form message-sent">
      <h3>Recibimos tu mensaje</h3>
      <p>Te respondemos al correo o al WhatsApp que nos dejaste.</p>
      <button
        type="button"
        className="button button-outline"
        onClick={onAnother}
      >
        Escribir otro mensaje
      </button>
    </Announcement>
  );
}

interface FieldsProps {
  initial: MessageInput;
  errors: MessageErrors;
}

function Fields({ initial, errors }: FieldsProps) {
  return (
    <>
      <FormField label="Nombre" error={errors.name}>
        {(control) => (
          <input
            {...control}
            name="name"
            autoComplete="name"
            maxLength={MAX_SENDER_LENGTH}
            defaultValue={initial.name}
          />
        )}
      </FormField>
      <FormField
        label="Correo o WhatsApp"
        hint="Para responderte."
        error={errors.reply}
      >
        {(control) => (
          <input
            {...control}
            name="reply"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={initial.reply}
          />
        )}
      </FormField>
      <FormField label="¿Sobre qué nos escribes?" error={errors.topic}>
        {(control) => (
          <select {...control} name="topic" defaultValue={initial.topic}>
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic]}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Mensaje" error={errors.body}>
        {(control) => (
          <textarea
            {...control}
            name="body"
            rows={5}
            maxLength={MAX_BODY_LENGTH}
            placeholder="Cuéntanos qué necesitas"
            defaultValue={initial.body}
          />
        )}
      </FormField>
    </>
  );
}

function Consent({ initial, errors }: FieldsProps) {
  const errorId = useId();
  return (
    <div className="message-consent">
      <label>
        <input
          type="checkbox"
          name="consent"
          value={AGREED}
          defaultChecked={initial.consent === AGREED}
          aria-invalid={errors.consent ? true : undefined}
          aria-describedby={errors.consent ? errorId : undefined}
        />
        Autorizo a Saray Arte &amp; Detalles a usar estos datos solo para
        responderme.
      </label>
      {errors.consent && (
        <p id={errorId} className="field-error">
          {errors.consent}
        </p>
      )}
    </div>
  );
}

function inputOf(result: MessageResult | undefined): MessageInput | undefined {
  return result && "input" in result ? result.input : undefined;
}

function MessageForm({
  submissionId,
  answered,
  whatsapp,
  onAnother,
}: ContactFormProps & { onAnother: () => void }) {
  const fetcher = useFetcher<MessageResult>();
  const form = useFocusFirstError(fetcher.data);
  const result = fetcher.data ?? answered;
  const isSending = fetcher.state === "submitting";
  if (result?.kind === "sent") return <Sent onAnother={onAnother} />;
  // Sin conexión no vuelve lo escrito: sigue valiendo lo de antes.
  const typed = inputOf(fetcher.data) ?? inputOf(answered);
  const fields: FieldsProps = {
    initial: typed ?? EMPTY_MESSAGE_INPUT,
    errors: result?.kind === "invalid" ? result.errors : {},
  };
  return (
    <fetcher.Form
      ref={form}
      method="post"
      // Sin JavaScript se recarga la portada: vuelve a esta parte.
      action="/?index#contacto"
      className="message-form"
      noValidate
    >
      {!isSending &&
        (result?.kind === "limited" || result?.kind === "failed") && (
          <Problem kind={result.kind} whatsapp={whatsapp} />
        )}
      <input type="hidden" name="submissionId" value={submissionId} />
      <Fields {...fields} />
      <Consent {...fields} />
      <button className="button button-primary" disabled={isSending}>
        {isSending ? "Enviando…" : "Enviar mensaje"}
      </button>
    </fetcher.Form>
  );
}

/** El formulario de la portada. Otro mensaje empieza con uno vacío. */
export function ContactForm({ answered, ...props }: ContactFormProps) {
  const [round, setRound] = useState(0);
  return (
    <MessageForm
      key={round}
      {...props}
      answered={round === 0 ? answered : undefined}
      onAnother={() => setRound(round + 1)}
    />
  );
}
