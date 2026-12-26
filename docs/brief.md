# Brief: Saray Arte & Detalles

## La idea

Página web de una tienda de artesanías colombianas y recuerdos de Medellín y
Antioquia. El diseño aprobado está en
[este lienzo](https://claude.ai/artifact/ShBaRJUahMBeV4esu7Bm5n), y su copia,
en `docs/mockups/`.

## Requisitos de la persona

- El contenido es fácil de gestionar para la administradora: agregar, cambiar
  y quitar productos, y agregar y modificar precios.
- Con descuento, la tienda muestra el precio anterior tachado y el nuevo al
  lado.
- Los pedidos se arman en el carrito y se envían por WhatsApp. Sin pasarela de
  pago por ahora.
- Categorías: Imanes, Imanes de guitarra, Tazas y pocillos, Platos.
- Lugares: Medellín, Guatapé, Comuna 13.
- Los precios del diseño son de ejemplo, en COP. El número de WhatsApp, el
  Instagram y el correo siguen como marcadores, y se editan desde el admin.
- Se ve bien en celular, tablet y escritorio.
- Se despliega en Cloudflare, con el dominio de la persona, para hacer las
  pruebas, igual que TruckConnect.

## Decisiones aprobadas

- React Router 7, TypeScript y Vite sobre Cloudflare Workers; D1 para los
  datos y R2 para las fotos. Tienda y admin son una sola app.
- Pruebas por túnel con nombre, como TruckConnect (`docs/DEMO.md`). Workers
  queda para cuando la tienda deba estar siempre en línea.
- El descuento es un campo opcional, «Precio con descuento», menor que el
  precio.
- Las pantallas de admin que el diseño no trae (ingreso, categorías, textos,
  mensajes, contacto) siguen el estilo de las dos que sí.

## Lo que ya hace la cáscara

- `/`: la primera sección de la portada.
- `/tienda`: los productos visibles desde la base, con su descuento.
- `/admin`: ingreso, lista de productos en solo lectura y cierre de sesión.

## Lo que falta

| Parte                                    | Mockup                                      |
| ---------------------------------------- | ------------------------------------------- |
| Portada completa y formulario            | `inicio`, `inicio-tablet`, `inicio-celular` |
| Tienda: buscar, filtrar, ordenar, página | `tienda`, `tienda-tablet`, `tienda-celular` |
| Detalle de producto                      | `producto`, `producto-celular`              |
| Carrito y envío por WhatsApp             | `pedido`, `pedido-celular`                  |
| Admin: lista de productos                | `admin-productos`                           |
| Admin: crear, editar, quitar, fotos      | `admin-editar`                              |
| Admin: categorías, textos y mensajes     | sin mockup                                  |
| Admin: WhatsApp, Instagram y correo      | sin mockup                                  |

## Por decidir

- El dominio de pruebas.
- Los precios reales. El descuento del imán de Guatapé ($18.000 a $15.000) es
  un ejemplo para ver el precio tachado.
- El ingreso no limita los intentos fallidos. Debe hacerlo antes de abrir la
  tienda al público.
- En Workers, comprobar que revisar la contraseña cabe en el límite de CPU del
  plan.
