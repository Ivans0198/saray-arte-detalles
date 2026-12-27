# Research: Administrar el catálogo

## Activar y recuperar la cuenta

- **Decision**: `npm run admin:enlace -- <correo>` crea un token al azar de 32 bytes, guarda solo su SHA-256 con vencimiento a 24 horas y muestra la dirección una vez. Con `--remoto` usa la base publicada. Usarlo guarda la contraseña y sube `session_version`.
- **Rationale**: nadie más conoce la contraseña y no hace falta un servicio de correo.
- **Alternatives considered**: contraseña inicial por chat (la conoce otra persona); correo de recuperación (servicio y dominio de envío por configurar); Cloudflare Access (saca el ingreso del diseño aprobado).

## Cerrar las otras sesiones

- **Decision**: la cookie firmada lleva `adminId` y `sessionVersion`. Si no coincide con la fila, la sesión no vale.
- **Rationale**: una columna basta; no hay tabla de sesiones que limpiar.
- **Alternatives considered**: guardar cada sesión en D1 (una escritura por ingreso sin beneficio para una sola cuenta).

## Fotos

- **Decision**: el navegador reduce cada foto a 1600 px de lado mayor y la convierte a JPEG antes de enviarla. El formulario manda fotos nuevas y orden en un solo envío. El Worker comprueba tamaño y primeros bytes, y guarda en R2 con un nombre al azar. `/media/:key` las sirve con caché permanente.
- **Rationale**: el plan gratis no da CPU para procesar imágenes. Un solo envío evita fotos huérfanas al cancelar y permite fotos en un producto nuevo.
- **Alternatives considered**: subir cada foto al elegirla (deja huérfanas); Cloudflare Images (de pago); reducir en el Worker (supera los 10 ms).
- **HEIC**: Safari lo abre y se convierte igual que las demás. Donde el navegador no puede, se explica cómo guardarla en JPG.

## Las fotos actuales

- **Decision**: siguen en `/fotos/*.jpg` como archivos de la app. `product_photos.path` guarda la dirección completa, sea `/fotos/…` o `/media/…`. Al eliminar un producto solo se borran de R2 las `/media/…`.
- **Rationale**: no hay que migrar archivos.

## Edición en dos dispositivos y doble envío

- **Decision**: `products.version` sube en cada guardado y el formulario manda la que leyó. Si no coincide, se avisa y se ofrece reemplazar o recargar. Un producto nuevo lleva `submission_id` único: el segundo envío devuelve el mismo producto.
- **Rationale**: las dos reglas quedan en la base, no en la pantalla.

## Sesión vencida mientras edita

- **Decision**: el formulario guarda su borrador en `sessionStorage` antes de enviar. El ingreso acepta `volver`, solo si empieza por `/admin`, y al regresar se restaura el texto. Las fotos nuevas no se restauran, y se dice.
- **Alternatives considered**: guardar borradores en el servidor (exige una sesión que ya venció).

## Buscar sin tildes

- **Decision**: se filtra en el servidor, en memoria, con `normalize("NFD")` sin diacríticos.
- **Rationale**: con 300 productos es inmediato, y SQLite no ignora tildes.

## Publicar

- **Decision**: antes de publicar la épica se activa R2 en la cuenta de Cloudflare, se crea el bucket `saray-fotos` y se corre `npm run publicar`.
- **Riesgo**: Cloudflare puede pedir una tarjeta para activar R2. Lo hace la persona dueña de la cuenta.
