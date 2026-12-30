-- Lo que escriben los clientes desde la portada. Solo agrega: la versión
-- anterior de la tienda sigue andando. Eliminar un mensaje borra su fila.
CREATE TABLE contact_messages (
  id INTEGER PRIMARY KEY,
  -- El mismo formulario, enviado dos veces, llega una sola.
  submission_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  reply_kind TEXT NOT NULL CHECK (reply_kind IN ('whatsapp', 'email')),
  reply_to TEXT NOT NULL CHECK (length(reply_to) BETWEEN 1 AND 254),
  topic TEXT NOT NULL CHECK (topic IN ('order', 'custom', 'wholesale', 'other')),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Nulo mientras no se lee.
  read_at TEXT
);

CREATE INDEX contact_messages_unread ON contact_messages (id) WHERE read_at IS NULL;
