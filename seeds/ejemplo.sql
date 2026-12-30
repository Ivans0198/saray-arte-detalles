-- Los 12 productos del diseño, con sus precios de ejemplo. El descuento del
-- imán de Guatapé también es de ejemplo: muestra el precio tachado.
WITH example (slug, name, category, place, price, discount_price, badge) AS (
  VALUES
    ('imanes-guitarra-medellin', 'Imanes guitarra de Medellín (juego de 4)', 'Imanes de guitarra', 'Medellín', 45000, NULL, NULL),
    ('imanes-guitarra-guatape', 'Imanes guitarra de Guatapé', 'Imanes de guitarra', 'Guatapé', 25000, NULL, NULL),
    ('iman-chiva', 'Imán chiva «Toma pues pa’ vos»', 'Imanes', 'Medellín', 12000, NULL, NULL),
    ('pocillo-comuna-13', 'Pocillo «Con cariño de Comuna 13»', 'Tazas y pocillos', 'Comuna 13', 25000, NULL, 'Pintado a mano'),
    ('iman-guatape-lago', 'Imán Guatapé lago y Peñol', 'Imanes', 'Guatapé', 18000, 15000, 'Pintado a mano'),
    ('taza-con-plato-medellin', 'Taza con plato «Con cariño de Medellín»', 'Tazas y pocillos', 'Medellín', 32000, NULL, 'Pintado a mano'),
    ('tacita-con-plato-medellin', 'Tacita con plato «Un detallito de Medellín»', 'Tazas y pocillos', 'Medellín', 28000, NULL, 'Pintado a mano'),
    ('iman-guacamaya', 'Imán guacamaya «Aquí te traje mor»', 'Imanes', 'Medellín', 12000, NULL, NULL),
    ('vasito-comuna-13', 'Vasito con plato «Recuerdo de Comuna 13»', 'Tazas y pocillos', 'Comuna 13', 26000, NULL, 'Pintado a mano'),
    ('iman-pueblito-paisa', 'Imán Pueblito Paisa «Un detallito de Medellín»', 'Imanes', 'Medellín', 12000, NULL, NULL),
    ('platos-decorativos', 'Platos decorativos pintados a mano', 'Platos', 'Medellín', 35000, NULL, 'Pintado a mano'),
    ('pocillo-con-plato-medellin', 'Pocillo con plato «Un detallito de Medellín»', 'Tazas y pocillos', 'Medellín', 30000, NULL, 'Pintado a mano')
)
INSERT OR IGNORE INTO products (slug, name, place, category_id, price, discount_price, badge, visible)
SELECT e.slug, e.name, e.place, c.id, e.price, e.discount_price, e.badge, 1
FROM example e
JOIN categories c ON c.name = e.category;

-- La foto de cada uno se llama como su dirección.
INSERT OR IGNORE INTO product_photos (product_id, path, position)
SELECT id, '/fotos/' || slug || '.jpg', 0
FROM products
WHERE slug IN (
  'imanes-guitarra-medellin',
  'imanes-guitarra-guatape',
  'iman-chiva',
  'pocillo-comuna-13',
  'iman-guatape-lago',
  'taza-con-plato-medellin',
  'tacita-con-plato-medellin',
  'iman-guacamaya',
  'vasito-comuna-13',
  'iman-pueblito-paisa',
  'platos-decorativos',
  'pocillo-con-plato-medellin'
);

-- Los destacados del diseño, si todavía no hay ninguno.
UPDATE products SET is_weekly = 1
WHERE slug = 'imanes-guitarra-medellin'
  AND NOT EXISTS (SELECT 1 FROM products WHERE is_weekly = 1);
UPDATE products SET is_top = 1
WHERE slug IN (
  'imanes-guitarra-medellin',
  'iman-chiva',
  'pocillo-comuna-13',
  'taza-con-plato-medellin'
) AND NOT EXISTS (SELECT 1 FROM products WHERE is_top = 1);
