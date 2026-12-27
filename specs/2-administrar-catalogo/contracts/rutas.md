# Contrato de rutas

Todas las de `/admin`, menos ingresar y activar, exigen sesión: sin ella
responden 302 a `/admin/ingresar?volver=<ruta>`. Los formularios que llegan de
otro sitio se rechazan.

| Ruta                     | Leer                               | Enviar                                                                                                          |
| ------------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `/admin/ingresar`        | formulario                         | correo y contraseña → 302 al panel; 401 si no coinciden; 429 si hay demasiados intentos                         |
| `/admin/activar/:token`  | formulario; 410 si venció o se usó | contraseña nueva → 302 al panel; 400 si es corta; 410 si el enlace no sirve                                     |
| `/admin/cuenta`          | formulario                         | contraseña actual y nueva → aviso de guardado; 400 con el error por campo                                       |
| `/admin`                 | lista, `?q=` y `?categoria=<id>`   | `intent=visibility` con `id` y `visible` → 200; 409 si no tiene fotos                                           |
| `/admin/productos/nuevo` | formulario vacío                   | campos y fotos → 302 a la lista; 400 con errores por campo                                                      |
| `/admin/productos/:id`   | producto; 404 si no existe         | `intent=save` → 302 a la lista; 400 con errores; 409 si `version` no coincide. `intent=delete` → 302 a la lista |
| `/admin/categorias`      | lista con cuántos productos tiene  | `intent=create`, `rename`, `move` o `delete` → 200; 400 si se repite; 409 si tiene productos                    |
| `/media/:key`            | la foto, con caché permanente; 404 | no aplica                                                                                                       |

## Fotos en el formulario de producto

- `photoOrder`: lista JSON en orden. Cada entrada es `{"id": 12}` (ya guardada) o `{"file": 0}` (nueva).
- `photoFile`: los archivos nuevos, en el orden de sus índices.
- Las guardadas que no aparecen en la lista se eliminan.

## Comando

`npm run admin:enlace -- <correo> [--remoto]` crea la cuenta si no existe y
muestra una dirección de activación de un solo uso.
