# Plan maestro: Saray Arte & Detalles

Sale de `docs/brief.md` y de las pantallas de `docs/mockups/`. Cada épica pasa
por spec, plan, tareas y tickets antes de escribir código.

## Épicas

| Orden | Épica                        | Alcance                                                                                                                                                                                                | Tamaño | Depende de | Spec                                 |
| ----- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------- | ------------------------------------ |
| 1     | Administrar el catálogo      | Cuenta de la administradora. Lista de productos con buscar y filtrar. Crear, editar, ocultar y eliminar productos. Precio y precio con descuento. Existencia, etiqueta, fotos. Categorías.             | L      | La cáscara | `specs/2-administrar-catalogo/` (#2) |
| 2     | Pedir por WhatsApp           | WhatsApp, Instagram y correo editables desde el panel. Detalle de producto. Carrito con cantidades. Datos de envío. Mensaje de WhatsApp con el pedido y el total.                                      | L      | 1          | Pendiente                            |
| 3     | Portada y recorrer la tienda | Portada completa: categorías, los más pedidos, pieza de la semana, cómo comprar y nosotros, con textos editables. Buscar, filtrar, ordenar y paginar la tienda. Formulario de contacto y sus mensajes. | L      | 1          | Pendiente                            |

## Orden y carriles

- La 1 va primero: las otras dos leen los productos, las categorías y la
  existencia que ella define. Además, deja cargar el catálogo real mientras se
  construye lo demás.
- La 2 va antes que la 3 porque sin pedidos la tienda no vende.
- La 2 y la 3 pueden ir en paralelo después de la 1. Comparten el encabezado, el
  pie y la tarjeta de producto, así que los cambios ahí se unen uno por uno.

## Decisiones que cruzan las épicas

- Los precios son pesos enteros. El descuento es opcional y menor que el precio.
- Las pantallas del panel que el diseño no trae siguen el estilo de las que sí.
- Las fotos nuevas se guardan en Cloudflare R2. Hay que activarlo en la cuenta
  antes de publicar la épica 1.
- No hay pasarela de pago: el pago y el envío se acuerdan por WhatsApp.

## Publicación

No es una épica. La tienda ya está en `https://saray.pacificode.app` y se publica
de nuevo al cerrar cada épica, según `docs/PUBLICAR.md`.
