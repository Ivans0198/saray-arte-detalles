-- Casos que el catálogo de ejemplo no tiene. Solo entran en la base de los e2e.
INSERT INTO categories (name, name_key, position) VALUES
  ('Recuerdos y detalles para toda la casa', 'recuerdos y detalles para toda la casa', 4);

INSERT INTO products (slug, name, place, category_id, availability, price, visible) VALUES
  ('prueba-sin-foto', 'Producto de prueba sin foto, con un nombre tan largo que ocupa varias líneas en la lista del panel de administración', 'Guatapé', 4, 'made_to_order', 1250000, 1),
  ('prueba-oculto', 'Producto de prueba oculto', 'Comuna 13', 1, 'sold_out', 20000, 0);

-- preparar-local.mjs guarda prueba.jpg en el almacén de fotos.
INSERT INTO product_photos (product_id, path, position)
SELECT id, '/media/prueba.jpg', 0 FROM products WHERE slug = 'prueba-oculto';

-- Visibles en la tienda: uno agotado, con descuento y nombre largo, y otro por encargo.
INSERT INTO products (slug, name, place, category_id, availability, badge, price, discount_price, visible) VALUES
  ('prueba-agotado', 'Producto de prueba agotado, con un nombre que ocupa varias líneas en la tarjeta', 'Medellín', 2, 'sold_out', 'Nuevo', 1250000, 990000, 1),
  ('prueba-por-encargo', 'Producto de prueba por encargo', 'Guatapé', 4, 'made_to_order', NULL, 60000, NULL, 1);

INSERT INTO product_photos (product_id, path, position)
SELECT id, '/media/prueba.jpg', 0 FROM products WHERE slug IN ('prueba-agotado', 'prueba-por-encargo');

-- No se puede mostrar en la tienda: le falta una foto.
INSERT INTO products (slug, name, place, category_id, price, visible) VALUES
  ('prueba-oculto-sin-foto', 'Producto de prueba oculto y sin foto', 'Medellín', 4, 15000, 0);

-- Un producto con todos sus datos y varias fotos.
UPDATE products
SET description = 'Lo pintamos a mano, uno por uno, con las flores de Santa Elena.
Ningún pocillo queda igual a otro.',
    material = 'Barro cocido y esmalte', size = '9 × 12 cm'
WHERE slug = 'pocillo-con-plato-medellin';
INSERT INTO product_photos (product_id, path, position)
SELECT id, '/fotos/pocillo-con-plato-medellin-2.jpg', 1 FROM products WHERE slug = 'pocillo-con-plato-medellin'
UNION ALL
SELECT id, '/fotos/pocillo-con-plato-medellin-3.jpg', 2 FROM products WHERE slug = 'pocillo-con-plato-medellin';

-- Un contacto ficticio: con él la tienda recibe pedidos.
UPDATE store_contact
SET whatsapp = '573001234567', instagram = 'tienda.prueba', email = 'tienda@example.test';
