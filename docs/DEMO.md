# Pruebas con tu dominio

La tienda corre en tu computador y un túnel con nombre de Cloudflare la publica
en tu dominio, como en TruckConnect. Funciona mientras el computador esté
prendido.

Abajo, `saray.tudominio.com` es un ejemplo: cámbialo por la dirección que elijas.

## Una sola vez

1. Instala `cloudflared` y entra a tu cuenta: `cloudflared tunnel login`.
2. Crea el túnel y apunta el DNS:

   ```bash
   cloudflared tunnel create saray
   cloudflared tunnel route dns saray saray.tudominio.com
   ```

3. Escribe `~/.cloudflared/saray.yml` con el id que imprimió `create`:

   ```yaml
   tunnel: <id del túnel>
   credentials-file: /home/<usuario>/.cloudflared/<id del túnel>.json
   ingress:
     - hostname: saray.tudominio.com
       service: http://localhost:3520
     - service: http_status:404
   ```

4. Instala el proyecto y crea la cuenta de la administradora:

   ```bash
   npm ci
   npm run db:local
   npm run admin:enlace -- correo@example.com
   ```

   El comando muestra un enlace de activación. Cambia `http://localhost:3520`
   por tu dirección y ábrelo cuando la tienda esté corriendo.

## Cada vez

En una terminal, la tienda compilada:

```bash
DEMO_HOST=saray.tudominio.com npm run demo
```

En otra, el túnel:

```bash
cloudflared tunnel --no-autoupdate --config ~/.cloudflared/saray.yml run
```

La tienda queda en `https://saray.tudominio.com` y el panel en
`https://saray.tudominio.com/admin`. Para apagarla, Ctrl+C en las dos.

## Problemas comunes

- **«Blocked request. This host is not allowed»**: falta `DEMO_HOST`, o no es
  el mismo host del túnel.
- **El puerto 3520 está ocupado**: hay otra copia corriendo, quizá `npm run dev`.
- **Los datos** viven en `.wrangler/state`. Si borras esa carpeta, se pierden
  los productos y la cuenta.
