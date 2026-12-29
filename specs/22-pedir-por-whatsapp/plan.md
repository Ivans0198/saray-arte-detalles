# Implementation Plan: Pedir por WhatsApp

**Branch**: `spec-22` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

**Generated with**: fabrica 0.6.14, Spec Kit 1.2.2

**Input**: Feature specification from `specs/22-pedir-por-whatsapp/spec.md`

## Summary

La tienda gana el detalle de producto y «Mi pedido». El pedido vive en el
navegador del cliente; el servidor solo responde los precios y la
disponibilidad de hoy. Al enviar, la tienda los comprueba y abre WhatsApp con
el mensaje escrito. El contacto es una fila en D1 que se cambia en el panel.

## Technical Context

**Language/Version**: TypeScript 5.9 estricto, Node 22.12 o más nuevo

**Primary Dependencies**: React Router 7, React 19, Vite. Ninguna dependencia nueva de ejecución

**Storage**: Cloudflare D1 (contacto y productos); `localStorage` del cliente (pedido)

**Testing**: Vitest contra una D1 real en memoria; Playwright y axe contra la app

**Target Platform**: Cloudflare Workers, plan gratis; navegadores actuales de celular y escritorio

**Project Type**: Aplicación web única, tienda y panel

**Performance Goals**: comprobar un pedido responde en menos de 1 segundo

**Constraints**: 10 ms de CPU por solicitud. Ningún dato del cliente llega al servidor

**Scale/Scope**: hasta 300 productos y 99 unidades por línea

## Constitution Check

| Principio                          | Estado | Cómo se cumple                                                                  |
| ---------------------------------- | ------ | ------------------------------------------------------------------------------- |
| I. Test primero                    | Pasa   | Cada historia y Foundational llevan sus tests antes del código                  |
| II. Historias entregables solas    | Pasa   | Cada historia es un PR. Las dependencias están en `tasks.md`                    |
| III. La spec aprobada no cambia    | Pasa   | Ningún ticket edita `specs/`                                                    |
| IV. Perfil del stack (obligatorio) | Pasa   | Sin `any`, constantes con nombre, errores con contexto, sin dependencias nuevas |

Revisado de nuevo después del diseño: sin violaciones.

## Project Structure

### Documentation (this feature)

```text
specs/22-pedir-por-whatsapp/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/rutas.md
└── tasks.md
```

### Source Code (repository root)

```text
app/
├── components/      # store-contact, product-gallery, quantity-field, order-line, order-summary
├── lib/             # reglas puras (contact-rules, order, order-message) y datos (*.server.ts)
├── routes/          # product, order, order-products, admin-contact
└── styles/          # un CSS por pantalla nueva
migrations/          # 0003_contacto.sql
tests/
├── unit/            # reglas y datos
└── *.spec.ts        # recorridos, capturas y accesibilidad, un archivo por historia
```

**Structure Decision**: se mantiene la estructura actual. Las reglas del pedido
y del mensaje son funciones puras, sin React ni navegador.

## Complexity Tracking

Sin violaciones que justificar.
