# Data Model: Administrar el catálogo

La migración `migrations/0002_catalogo.sql` crea `categories` y
`product_photos`, y reconstruye `products` y `admins` conservando sus datos
(FR-019).

## categories

| Campo      | Tipo   | Regla                                                        |
| ---------- | ------ | ------------------------------------------------------------ |
| `id`       | entero | clave                                                        |
| `name`     | texto  | obligatorio, de 1 a 40 caracteres                            |
| `name_key` | texto  | único: `name` sin tildes, en minúsculas y sin espacios extra |
| `position` | entero | orden en el panel y la tienda                                |

Nace con Imanes, Imanes de guitarra, Tazas y pocillos, y Platos. No se elimina
una categoría con productos (clave foránea con `RESTRICT`).

## products

| Campo            | Tipo          | Regla                                                                    |
| ---------------- | ------------- | ------------------------------------------------------------------------ |
| `id`             | entero        | clave                                                                    |
| `slug`           | texto         | único; sale del nombre, con `-2`, `-3` si se repite; no cambia al editar |
| `submission_id`  | texto o nulo  | único; evita el doble envío al crear                                     |
| `name`           | texto         | obligatorio, de 1 a 120 caracteres                                       |
| `description`    | texto         | hasta 1.000 caracteres, vacío por defecto                                |
| `material`       | texto         | hasta 120 caracteres, vacío por defecto                                  |
| `size`           | texto         | hasta 120 caracteres, vacío por defecto                                  |
| `place`          | texto         | `Medellín`, `Guatapé` o `Comuna 13`                                      |
| `category_id`    | entero        | obligatorio, de `categories`                                             |
| `availability`   | texto         | `in_stock`, `made_to_order` o `sold_out`; nace `in_stock`                |
| `badge`          | texto o nulo  | `Pintado a mano`, `Nuevo` o nulo                                         |
| `price`          | entero        | pesos, mayor que 0                                                       |
| `discount_price` | entero o nulo | mayor que 0 y menor que `price`                                          |
| `visible`        | 0 o 1         | nace en 0                                                                |
| `version`        | entero        | nace en 1 y sube en cada guardado                                        |

**Se ve en la tienda** cuando `visible = 1` y tiene al menos una foto.
Mostrar un producto sin fotos se rechaza. Quitar la última foto de un producto
visible también se rechaza: primero hay que ocultarlo.

**Contadores**: «Publicados» son los que se ven en la tienda, «Agotados» los que
tienen `sold_out`, y «Ocultos» los que tienen `visible = 0`. Un producto puede
contar en más de uno.

## product_photos

| Campo        | Tipo   | Regla                                       |
| ------------ | ------ | ------------------------------------------- |
| `id`         | entero | clave                                       |
| `product_id` | entero | de `products`; se borra con él              |
| `path`       | texto  | `/fotos/…` (de la app) o `/media/…` (en R2) |
| `position`   | entero | única por producto; 0 es la principal       |

Máximo 8 por producto.

## admins

| Campo             | Tipo         | Regla                                    |
| ----------------- | ------------ | ---------------------------------------- |
| `id`              | entero       | clave                                    |
| `email`           | texto        | único, en minúsculas                     |
| `password_hash`   | texto o nulo | nulo mientras la cuenta no se activa     |
| `session_version` | entero       | nace en 1; sube al cambiar la contraseña |

## admin_links

| Campo        | Tipo         | Regla                                    |
| ------------ | ------------ | ---------------------------------------- |
| `id`         | entero       | clave                                    |
| `admin_id`   | entero       | de `admins`                              |
| `token_hash` | texto        | único; SHA-256 del token, nunca el token |
| `expires_at` | texto (ISO)  | 24 horas después de crearlo              |
| `used_at`    | texto o nulo | se marca al usarlo                       |

Crear un enlace nuevo anula los anteriores de esa cuenta.
