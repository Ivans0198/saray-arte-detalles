-- Precios en pesos colombianos enteros. discount_price, si existe, es lo que
-- paga el cliente; price pasa a ser el precio anterior, tachado.
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  place TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  discount_price INTEGER CHECK (discount_price IS NULL OR (discount_price > 0 AND discount_price < price)),
  badge TEXT,
  photo TEXT NOT NULL,
  visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1))
);

CREATE TABLE admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);
