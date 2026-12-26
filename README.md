# Saray Arte & Detalles

Tienda web de artesanías colombianas y recuerdos de Medellín y Antioquia, con
panel de administración. El alcance está en [`docs/brief.md`](docs/brief.md).

## Correrla

Necesita Node 22.12 o más nuevo.

```bash
npm ci
npm run dev          # http://localhost:3520, con los productos de ejemplo
npm run admin:crear  # crea la cuenta para entrar a /admin
```

Para publicarla en tu dominio desde tu computador:
[`docs/DEMO.md`](docs/DEMO.md).

## Comprobarla

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium  # la primera vez
npm run e2e
```
