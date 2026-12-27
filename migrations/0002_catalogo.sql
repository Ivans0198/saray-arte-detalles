-- Categorías propias, varias fotos por producto y cuentas que se activan con
-- un enlace. products y admins se copian a tablas nuevas porque SQLite no deja
-- cambiar las reglas de una columna.

-- name_key es el nombre sin tildes ni mayúsculas: impide repetir una categoría.
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  name_key TEXT NOT NULL UNIQUE,
  position INTEGER NOT NULL
);

INSERT INTO categories (name, name_key, position) VALUES
  ('Imanes', 'imanes', 0),
  ('Imanes de guitarra', 'imanes de guitarra', 1),
  ('Tazas y pocillos', 'tazas y pocillos', 2),
  ('Platos', 'platos', 3);

ALTER TABLE products RENAME TO products_old;

-- Precios en pesos colombianos enteros. discount_price, si existe, es lo que
-- paga el cliente; price pasa a ser el precio anterior, tachado.
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  submission_id TEXT UNIQUE,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
  material TEXT NOT NULL DEFAULT '' CHECK (length(material) <= 120),
  size TEXT NOT NULL DEFAULT '' CHECK (length(size) <= 120),
  place TEXT NOT NULL CHECK (place IN ('Medellín', 'Guatapé', 'Comuna 13')),
  category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  availability TEXT NOT NULL DEFAULT 'in_stock'
    CHECK (availability IN ('in_stock', 'made_to_order', 'sold_out')),
  badge TEXT CHECK (badge IN ('Pintado a mano', 'Nuevo')),
  price INTEGER NOT NULL CHECK (typeof(price) = 'integer' AND price > 0),
  discount_price INTEGER CHECK (
    discount_price IS NULL
    OR (typeof(discount_price) = 'integer' AND discount_price > 0 AND discount_price < price)
  ),
  visible INTEGER NOT NULL DEFAULT 0 CHECK (visible IN (0, 1)),
  version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX products_category ON products (category_id);

-- Una categoría desconocida deja category_id vacío y detiene la migración: es
-- mejor que perder el producto en silencio.
INSERT INTO products (id, slug, name, place, category_id, badge, price, discount_price, visible)
SELECT o.id, o.slug, o.name, o.place, c.id, o.badge, o.price, o.discount_price, o.visible
FROM products_old o
LEFT JOIN categories c ON c.name = o.category;

-- La posición 0 es la foto principal. Máximo 8 por producto.
CREATE TABLE product_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position BETWEEN 0 AND 7),
  UNIQUE (product_id, position)
);

INSERT INTO product_photos (product_id, path, position)
SELECT id, photo, 0 FROM products_old;

DROP TABLE products_old;

ALTER TABLE admins RENAME TO admins_old;

-- Sin contraseña mientras la cuenta no se activa. session_version sube al
-- cambiarla, y cierra las demás sesiones.
CREATE TABLE admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  session_version INTEGER NOT NULL DEFAULT 1
);

INSERT INTO admins (id, email, password_hash)
SELECT id, email, password_hash FROM admins_old;

DROP TABLE admins_old;

-- Enlaces de activación de un solo uso. Se guarda el SHA-256, nunca el token.
CREATE TABLE admin_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL REFERENCES admins (id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE INDEX admin_links_admin ON admin_links (admin_id);
