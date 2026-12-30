-- La portada: qué productos se destacan y los textos que cambia la
-- administradora. Solo agrega: la versión anterior de la tienda sigue andando.

ALTER TABLE products ADD COLUMN is_weekly INTEGER NOT NULL DEFAULT 0
  CHECK (is_weekly IN (0, 1));
-- Son hasta cuatro. Lo comprueba la sentencia que guarda el producto.
ALTER TABLE products ADD COLUMN is_top INTEGER NOT NULL DEFAULT 0
  CHECK (is_top IN (0, 1));

-- La pieza de la semana es una sola.
CREATE UNIQUE INDEX products_weekly ON products (is_weekly) WHERE is_weekly = 1;

-- Los que destaca el diseño, si están en el catálogo.
UPDATE products SET is_weekly = 1 WHERE slug = 'imanes-guitarra-medellin';
UPDATE products SET is_top = 1 WHERE slug IN (
  'imanes-guitarra-medellin',
  'iman-chiva',
  'pocillo-comuna-13',
  'taza-con-plato-medellin'
);

-- Hay una sola fila: por eso el id no puede ser otro que 1.
CREATE TABLE store_texts (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  welcome_title TEXT NOT NULL CHECK (length(welcome_title) BETWEEN 1 AND 80),
  welcome_tagline TEXT NOT NULL CHECK (length(welcome_tagline) BETWEEN 1 AND 80),
  welcome_body TEXT NOT NULL CHECK (length(welcome_body) BETWEEN 1 AND 600),
  about_title TEXT NOT NULL CHECK (length(about_title) BETWEEN 1 AND 120),
  about_body TEXT NOT NULL CHECK (length(about_body) BETWEEN 1 AND 2000),
  about_closing TEXT NOT NULL CHECK (length(about_closing) BETWEEN 1 AND 200),
  -- Vacío es «sin escribir»: la tienda no enlaza esa página.
  shipping_body TEXT NOT NULL DEFAULT '' CHECK (length(shipping_body) <= 3000)
);

INSERT INTO store_texts (
  id, welcome_title, welcome_tagline, welcome_body,
  about_title, about_body, about_closing
) VALUES (
  1,
  'Artesanías colombianas y recuerdos bonitos',
  'Un pedacito de Colombia hecho arte.',
  'Descubre artesanías y recuerdos únicos, elaborados y pintados a mano, inspirados en la belleza, la cultura, los paisajes y las tradiciones de Colombia.

Encuentra imanes, tazas, pocillos y detalles especiales para regalar, coleccionar o llevar contigo un recuerdo de nuestra tierra. Cada pieza tiene una historia, cada detalle lleva nuestro sello artesanal.',
  'Detrás de cada detalle hay una historia de Antioquia',
  'Saray nació de la pasión por la cultura, las tradiciones y la riqueza de nuestra tierra, con la convicción de que los pequeños detalles tienen el poder de contar grandes historias.

Creemos que cada lugar tiene una esencia especial, no solo por sus paisajes y colores, sino también por su gente, sus costumbres y esas historias que hacen única a cada región.

De esa inspiración nació Saray: un proyecto que busca transformar la cultura y las tradiciones en recuerdos llenos de vida, elaborados con creatividad, dedicación y amor por lo nuestro.

A través de nuestras artesanías pintadas a mano, queremos resaltar la belleza de Colombia y llevar un pedacito de su identidad a cada persona.',
  'Saray Arte & Detalles: donde la cultura se convierte en arte y cada recuerdo cuenta una historia.'
);
