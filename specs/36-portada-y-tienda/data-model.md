# Data Model: Portada y recorrer la tienda

`migrations/0004_portada.sql` hace los tres cambios. No borra nada.

## products (cambia)

| Campo       | Tipo  | Regla                                                       |
| ----------- | ----- | ----------------------------------------------------------- |
| `is_weekly` | 0 o 1 | nace en 0; un índice único permite un solo 1                |
| `is_top`    | 0 o 1 | nace en 0; hasta 4 con 1, y lo comprueba la misma sentencia |

La migración marca, si existen: `imanes-guitarra-medellin` como pieza de la
semana y más pedido; `iman-chiva`, `pocillo-comuna-13` y
`taza-con-plato-medellin` como más pedidos.

Los más pedidos salen por id. «Más nuevos» es el id de mayor a menor.
«Destacados» es la pieza de la semana, los más pedidos y después los más nuevos.

## store_texts

Una sola fila, con `id` siempre 1. Nace con los textos del diseño.

| Campo             | Regla                              |
| ----------------- | ---------------------------------- |
| `welcome_title`   | de 1 a 80 caracteres               |
| `welcome_tagline` | de 1 a 80 caracteres               |
| `welcome_body`    | de 1 a 600 caracteres, con saltos  |
| `about_title`     | de 1 a 120 caracteres              |
| `about_body`      | de 1 a 2000 caracteres, con saltos |
| `about_closing`   | de 1 a 200 caracteres              |
| `shipping_body`   | de 0 a 3000 caracteres; nace vacío |

## contact_messages

| Campo           | Regla                                                     |
| --------------- | --------------------------------------------------------- |
| `id`            | entero                                                    |
| `submission_id` | único: el mismo formulario llega una vez                  |
| `name`          | de 1 a 80 caracteres                                      |
| `reply_kind`    | `whatsapp` o `email`                                      |
| `reply_to`      | el número con código de país y sin `+`, o el correo       |
| `topic`         | `order`, `custom`, `wholesale` u `other`                  |
| `body`          | de 1 a 1000 caracteres, con saltos                        |
| `created_at`    | fecha y hora UTC; el panel la muestra en hora de Colombia |
| `read_at`       | nulo mientras no se lee                                   |

La autorización es obligatoria para enviar, así que todo mensaje guardado la tiene.
Eliminar borra la fila.

## Búsqueda (dirección)

| Parámetro   | Valor                                     | Si no se entiende |
| ----------- | ----------------------------------------- | ----------------- |
| `q`         | texto, hasta 80 caracteres                | se recorta        |
| `categoria` | id de categoría; se puede repetir         | se ignora         |
| `lugar`     | uno de los lugares                        | todos             |
| `orden`     | `menor-precio`, `mayor-precio` o `nuevos` | destacados        |
| `pagina`    | desde 1; doce productos por página        | la más cercana    |
