# Contrato de rutas

| Ruta                  | Leer                                                                                   | Enviar                                                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `/tienda`             | los productos de la página, el total, y las categorías y lugares que se pueden filtrar | no aplica                                                                                                                                     |
| `/`                   | textos, destacados, categorías con foto y contacto                                     | un mensaje → 200 con aviso; 400 con errores por campo; 429 si son demasiados; 503 si no se guardó. Lo escrito se conserva en los tres últimos |
| `/envios-y-cambios`   | el texto; 404 si está vacío                                                            | no aplica                                                                                                                                     |
| `/admin/textos`       | los siete textos; sin sesión, 302 a ingresar                                           | los siete → 200 con aviso; 400 con errores por campo; 503 si no llegó                                                                         |
| `/admin/mensajes`     | la lista, del más nuevo al más viejo, 20 por página; sin sesión, 302                   | no aplica                                                                                                                                     |
| `/admin/mensajes/:id` | un mensaje; 404 si no existe; sin sesión, 302                                          | `intent=read` → queda leído; `intent=delete` → se elimina y vuelve a la lista                                                                 |
| `/admin/productos/*`  | además, si está destacado                                                              | además, `isWeekly` e `isTop`; 400 con los cuatro nombres si ya hay cuatro más pedidos                                                         |

Todas las pantallas de la tienda leen el contacto y si «Envíos y cambios» tiene
texto, para el pie. Ninguna lleva al panel.

## Autorización del formulario

> Autorizo a Saray Arte & Detalles a usar estos datos solo para responderme.

Es una propuesta: la revisa quien responde por la tienda.
