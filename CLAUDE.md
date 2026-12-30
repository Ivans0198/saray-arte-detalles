# CLAUDE.md: Saray Arte & Detalles

## Project

Tienda web de artesanías colombianas y recuerdos de Medellín y Antioquia, con
un panel para que la administradora gestione el catálogo. Los pedidos se
arman en el carrito y salen por WhatsApp; no hay pasarela de pago. El punto de
partida es `docs/brief.md`, y las pantallas aprobadas están en `docs/mockups/`.

Stack: React Router 7 con TypeScript sobre Cloudflare Workers, D1 (datos) y R2
(fotos). Its stack profile is
`.factory/rules/stacks/<stack>.md`, with `<stack>` taken from `factory.json`
→ `stack`.

Lo que no se deduce del código:

- Los precios son pesos enteros. `discount_price` es lo que paga el cliente y
  `price` pasa a ser el precio anterior, tachado.
- `npm run dev` prepara solo la base local (`.wrangler/state`). Los e2e usan
  otra (`.wrangler/e2e`), que se borra en cada corrida.
- Leer una dirección nunca cambia datos: el navegador la puede pedir por
  adelantado. Por eso un mensaje se marca leído con un envío de la pantalla.
- Un e2e que cambia el catálogo lleva `@cambia` y usa su propio producto: esos
  corren al final y de uno en uno, para no mover las listas que capturan los
  demás. El que cambia el contacto, los textos o los destacados los
  devuelve, y el que envía mensajes los borra.
- `@cloudflare/vite-plugin` va en la línea 1.x: la 2.x deja de leer
  `wrangler.jsonc` y pide migrar a la CLI `cf`.
- En la demo por túnel, `vite.config.ts` cierra `/cdn-cgi/`: ahí Cloudflare
  sirve un explorador de la base sin contraseña. `tests/demo.spec.ts` lo vigila.
- Para publicarla en el dominio desde el computador: `docs/DEMO.md`.

## Project skills

| Skill                                   | Load it when…                  |
| --------------------------------------- | ------------------------------ |
| <!-- add project skills here, e.g.: --> |                                |
| <!-- `go-practices` -->                 | <!-- touching any .go file --> |

## Factory rules

The `fabrica` plugin runs this project. Its rules are below; they are a copy
that `fabrica-setup refresh` keeps up to date, so change them in the plugin,
not here.

@.factory/rules/fabrica.md
