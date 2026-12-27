# Publicar en Cloudflare Workers

La tienda está en `https://saray.pacificode.app`, con su base D1 `saray`.

Desde un computador con acceso a la cuenta de Cloudflare dueña del dominio:

```bash
npx wrangler login
npm ci
npm run publicar
```

`publicar` aplica las migraciones pendientes, compila y despliega. No carga los
productos de ejemplo ni cambia `SESSION_SECRET`, que ya está guardado.

## La primera publicación

Se hizo desde una sesión de Claude en la nube, con las fotos y los estilos
dentro del Worker y no como archivos estáticos: la red de esas sesiones cambia
la clave que Cloudflare usa para subirlos. Pesa 2,8 MB de los 3 MB del plan
gratis, así que con más fotos ya no cabe. `npm run publicar` usa la forma normal
y no tiene ese límite.
