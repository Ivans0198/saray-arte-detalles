# Implementation Plan: Portada y recorrer la tienda

**Branch**: `spec-36` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

**Generated with**: fabrica 0.6.14, Spec Kit 1.2.2

**Input**: Feature specification from `specs/36-portada-y-tienda/spec.md`

## Summary

La tienda se busca y se filtra con un formulario que escribe en la dirección.
La portada lee de D1 los destacados, las categorías y los textos. El formulario
de contacto guarda mensajes que solo se ven en el panel.

## Technical Context

**Language/Version**: TypeScript 5.9 estricto, Node 22.12 o más nuevo

**Primary Dependencies**: React Router 7, React 19, Vite. Ninguna dependencia nueva de ejecución

**Storage**: Cloudflare D1: destacados, textos y mensajes

**Testing**: Vitest contra una D1 real en memoria; Playwright y axe contra la app

**Target Platform**: Cloudflare Workers, plan gratis; navegadores actuales de celular y escritorio

**Project Type**: Aplicación web única, tienda y panel

**Performance Goals**: buscar entre 300 productos responde en menos de 1 segundo

**Constraints**: 10 ms de CPU por solicitud. El Worker publicado pesa 2838 KiB de los 3072 KiB del plan gratis: esta épica no agrega fotos ni fuentes

**Scale/Scope**: hasta 300 productos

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
specs/36-portada-y-tienda/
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
├── components/      # store-filters, pagination, add-one, store-menu, home-*, contact-form
├── lib/             # reglas puras (store-query, store-text-rules, message-rules) y datos (*.server.ts)
├── routes/          # store, home, shipping, admin-texts, admin-messages, admin-message, admin-layout
└── styles/          # un CSS por pantalla nueva
migrations/          # 0004_portada.sql
tests/
├── unit/            # reglas y datos
└── *.spec.ts        # recorridos, capturas y accesibilidad, un archivo por historia
```

**Structure Decision**: se mantiene la estructura actual.

## Complexity Tracking

Sin violaciones que justificar.
