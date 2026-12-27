-- Los 12 productos como los guardaba la primera migración: con la categoría
-- como texto y una sola foto. No se actualiza: es el punto de partida del test.
INSERT OR IGNORE INTO products (slug, name, category, place, price, discount_price, badge, photo) VALUES
  ('imanes-guitarra-medellin', 'Imanes guitarra de Medellín (juego de 4)', 'Imanes de guitarra', 'Medellín', 45000, NULL, NULL, '/fotos/imanes-guitarra-medellin.jpg'),
  ('imanes-guitarra-guatape', 'Imanes guitarra de Guatapé', 'Imanes de guitarra', 'Guatapé', 25000, NULL, NULL, '/fotos/imanes-guitarra-guatape.jpg'),
  ('iman-chiva', 'Imán chiva «Toma pues pa’ vos»', 'Imanes', 'Medellín', 12000, NULL, NULL, '/fotos/iman-chiva.jpg'),
  ('pocillo-comuna-13', 'Pocillo «Con cariño de Comuna 13»', 'Tazas y pocillos', 'Comuna 13', 25000, NULL, 'Pintado a mano', '/fotos/pocillo-comuna-13.jpg'),
  ('iman-guatape-lago', 'Imán Guatapé lago y Peñol', 'Imanes', 'Guatapé', 18000, 15000, 'Pintado a mano', '/fotos/iman-guatape-lago.jpg'),
  ('taza-con-plato-medellin', 'Taza con plato «Con cariño de Medellín»', 'Tazas y pocillos', 'Medellín', 32000, NULL, 'Pintado a mano', '/fotos/taza-con-plato-medellin.jpg'),
  ('tacita-con-plato-medellin', 'Tacita con plato «Un detallito de Medellín»', 'Tazas y pocillos', 'Medellín', 28000, NULL, 'Pintado a mano', '/fotos/tacita-con-plato-medellin.jpg'),
  ('iman-guacamaya', 'Imán guacamaya «Aquí te traje mor»', 'Imanes', 'Medellín', 12000, NULL, NULL, '/fotos/iman-guacamaya.jpg'),
  ('vasito-comuna-13', 'Vasito con plato «Recuerdo de Comuna 13»', 'Tazas y pocillos', 'Comuna 13', 26000, NULL, 'Pintado a mano', '/fotos/vasito-comuna-13.jpg'),
  ('iman-pueblito-paisa', 'Imán Pueblito Paisa «Un detallito de Medellín»', 'Imanes', 'Medellín', 12000, NULL, NULL, '/fotos/iman-pueblito-paisa.jpg'),
  ('platos-decorativos', 'Platos decorativos pintados a mano', 'Platos', 'Medellín', 35000, NULL, 'Pintado a mano', '/fotos/platos-decorativos.jpg'),
  ('pocillo-con-plato-medellin', 'Pocillo con plato «Un detallito de Medellín»', 'Tazas y pocillos', 'Medellín', 30000, NULL, 'Pintado a mano', '/fotos/pocillo-con-plato-medellin.jpg');
