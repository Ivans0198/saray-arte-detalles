# Publicar en Cloudflare Workers

La tienda está en `https://saray.pacificode.app`, con su base D1 `saray`.

Hazlo desde un computador, con acceso a la cuenta de Cloudflare dueña del
dominio. Sigue el orden: `npm run publicar` cambia la base antes de desplegar, y
sin el almacén de fotos no puede desplegar: seguiría en vivo la versión anterior.

## 1. Prepara el computador

```bash
git switch main
git pull
npm ci
npx wrangler login
npx wrangler whoami
```

`whoami` tiene que mostrar la cuenta dueña del dominio.

## 2. Activa el almacén de fotos (una sola vez)

Las fotos que sube la administradora se guardan en R2.

1. En el panel de Cloudflare, entra a **R2** y actívalo. Puede pedir una
   tarjeta. El uso gratis de cada mes incluye 10 GB guardados, 1 millón de
   escrituras y 10 millones de lecturas; lo que pase de ahí se cobra
   ([precios](https://developers.cloudflare.com/r2/pricing/)).
2. Crea el bucket, con este nombre exacto:

   ```bash
   npx wrangler r2 bucket create saray-fotos
   ```

   Si pregunta si agrega la configuración por ti, responde **no**: ya está.

3. Comprueba que `saray-fotos` sale en la lista:

   ```bash
   npx wrangler r2 bucket list
   ```

## 3. Anota el punto de regreso

```bash
npx wrangler d1 time-travel info saray
npx wrangler deployments status
```

Guarda el `bookmark` del primero, que es la base como está ahora, y el id de la
versión del segundo, que es la tienda como está ahora. Si después repites la
publicación, conserva estos dos: los nuevos ya no sirven para volver. En el plan
gratis, el de la base vale por 7 días.

## 4. Publica

```bash
npm run publicar
```

Aplica las migraciones pendientes, compila y despliega. No carga los productos
de ejemplo ni cambia `SESSION_SECRET`, que ya está guardado.

## 5. Da acceso a la administradora

```bash
npm run admin:enlace -- correo@example.com --remoto
```

El comando crea la cuenta, si no existe, y muestra un enlace de activación. Con
él, la administradora elige su contraseña: nadie más la conoce.

- Mándaselo por un canal privado. Quien lo abra puede quedarse con la cuenta.
- Sirve una sola vez y vence a las 24 horas.
- Si olvida la contraseña, genera otro. Al usarlo, la anterior deja de servir y
  se cierran las sesiones abiertas.

## 6. Pon el contacto de la tienda

Sin un WhatsApp guardado, la tienda no recibe pedidos. La administradora lo pone
desde el panel:

1. Entra a `/admin` y abre **Contacto**.
2. Escribe el WhatsApp de la tienda, con o sin el 57. Ahí llegan los pedidos.
3. Escribe el Instagram y el correo, si los tiene. Son opcionales.
4. Pulsa **Guardar**. El pie de la tienda enlaza a los que escribió.

Se puede cambiar cuando quiera: los pedidos siguientes van al número nuevo.

## 7. Prepara la portada

Todo se cambia desde `/admin`, sin tocar código:

- **Destacados:** en cada producto, «Dónde se muestra». Hay una pieza de la
  semana y caben hasta cuatro más pedidos.
- **Portada y textos:** la bienvenida, «Nosotros» y «Envíos y cambios». Sin
  texto, «Envíos y cambios» no sale en la tienda.
- **Mensajes:** lo que escriben desde la portada, con cuántos hay sin leer. No
  llega ningún aviso al correo: hay que entrar a verlos.

Quien responde por la tienda debe revisar el texto con el que el cliente
autoriza usar sus datos: está sobre el botón «Enviar mensaje».

## 8. Compruébalo

1. Abre la tienda: se ven los productos con sus fotos.
2. La administradora entra a `/admin` y crea un producto de prueba con una foto.
3. Lo muestra y lo mira en la tienda. Si la foto se ve, el almacén funciona.
4. Lo elimina.
5. Abre la portada: sale la pieza de la semana, las categorías y los más pedidos.
6. Escribe un mensaje de prueba en «Hablemos». En el panel, el menú dice que hay uno
   sin leer: ábrelo, prueba el botón para responder y elimínalo.
7. Desde un celular, agrega un producto a **Mi pedido** y envíalo. WhatsApp se
   abre con el número de la tienda y el mensaje escrito.

## Si algo sale mal

Mira qué versión está en vivo con `npx wrangler deployments status`.

- **Sigue la versión que anotaste:** `publicar` falló antes de desplegar.
  Arregla el error y repite `npm run publicar`. Mientras tanto, la tienda sigue
  andando.
- **Está la nueva y no funciona:** devuelve solo la tienda.

Desde la migración 0004, las migraciones solo agregan: la versión anterior
funciona con la base nueva. Devuelve también la base solo si se dañaron los
datos, porque se pierden los cambios y los mensajes que llegaron después.

Devolver la tienda, con el id que anotaste:

```bash
npx wrangler rollback <id de la versión>
```

Devolver la base, con el `bookmark` que anotaste. Se pierde lo que se haya
guardado después:

```bash
npx wrangler d1 time-travel restore saray --bookmark=<bookmark>
```

## La primera publicación

Se hizo desde una sesión de Claude en la nube, con las fotos y los estilos
dentro del Worker y no como archivos estáticos: la red de esas sesiones cambia
la clave que Cloudflare usa para subirlos. Pesa cerca de 2,8 MB de los 3 MB del
plan gratis, así que con más fotos en el repositorio ya no cabe. Las que sube la
administradora no cuentan: van en R2. `npm run publicar` usa la forma normal
y no tiene ese límite.
