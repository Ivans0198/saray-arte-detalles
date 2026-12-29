-- El contacto que muestra la tienda y el número al que llegan los pedidos. Es
-- uno solo: por eso el id no puede ser otro que 1. Nulo es «sin configurar».
CREATE TABLE store_contact (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  -- Con código de país y sin +, como lo pide wa.me.
  whatsapp TEXT CHECK (
    length(whatsapp) BETWEEN 8 AND 15 AND whatsapp NOT GLOB '*[^0-9]*'
  ),
  instagram TEXT CHECK (length(instagram) BETWEEN 1 AND 30),
  email TEXT CHECK (length(email) BETWEEN 1 AND 254)
);

INSERT INTO store_contact (id) VALUES (1);
