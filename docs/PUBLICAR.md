# Publicar en Cloudflare Workers

La tienda está en `https://saray.pacificode.app`, con su base D1 `saray`.

Hazlo desde un computador, con acceso a la cuenta de Cloudflare dueña del
dominio. Sigue el orden: `npm run publicar` cambia la base antes de desplegar, y
sin el almacén de fotos no puede desplegar. La tienda quedaría caída.

## 1. Prepara el computador

```bash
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

3. Comprueba que `saray-fotos` sale en la lista:

   ```bash
   npx wrangler r2 bucket list
   ```

## 3. Anota el punto de regreso de la base

```bash
npx wrangler d1 time-travel info saray
```

Guarda el `bookmark` que muestra: con él se puede devolver la base a como está
ahora. En el plan gratis sirve por 7 días.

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

## 6. Compruébalo

1. Abre la tienda: se ven los productos con sus fotos.
2. Entra a `/admin` y crea un producto de prueba con una foto.
3. Muéstralo y míralo en la tienda. Si la foto se ve, el almacén funciona.
4. Elimínalo.

Si algo sale mal, devuelve la base y la versión de la tienda, las dos: la
versión anterior no funciona con la base nueva. Se pierde lo que se haya
guardado después de publicar.

```bash
npx wrangler d1 time-travel restore saray --bookmark=<bookmark>
npx wrangler rollback
```

## La primera publicación

Se hizo desde una sesión de Claude en la nube, con las fotos y los estilos
dentro del Worker y no como archivos estáticos: la red de esas sesiones cambia
la clave que Cloudflare usa para subirlos. Pesa 2,8 MB de los 3 MB del plan
gratis, así que con más fotos ya no cabe. `npm run publicar` usa la forma normal
y no tiene ese límite.
