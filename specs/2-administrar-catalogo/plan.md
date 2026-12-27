# Implementation Plan: Administrar el catálogo

**Branch**: `spec-2` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Generated with**: fabrica 0.6.14, Spec Kit 1.2.2

**Input**: Feature specification from `specs/2-administrar-catalogo/spec.md`

## Summary

El panel pasa de una lista de solo lectura a gestionar el catálogo completo:
cuenta con enlace de activación, formulario de producto, visibilidad, fotos,
categorías y borrado. Todo vive en la misma app de React Router: los `loader`
leen de D1, los `action` validan y escriben, y las fotos van a R2.

## Technical Context

**Language/Version**: TypeScript 5.9 estricto, Node 22.12 o más nuevo

**Primary Dependencies**: React Router 7, React 19, Vite. Ninguna dependencia nueva de ejecución

**Storage**: Cloudflare D1 (datos) y R2, binding `FOTOS` (fotos subidas)

**Testing**: Vitest contra una D1 real en memoria; Playwright y axe contra la app

**Target Platform**: Cloudflare Workers, plan gratis; navegadores actuales de celular y escritorio

**Project Type**: Aplicación web única, tienda y panel

**Performance Goals**: la lista de 300 productos responde en menos de 1 segundo

**Constraints**: 10 ms de CPU por solicitud en el plan gratis. Las fotos se reducen en el navegador, nunca en el Worker

**Scale/Scope**: una administradora, hasta 300 productos y 8 fotos por producto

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
specs/2-administrar-catalogo/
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
├── components/      # admin-shell, product-form, photo-fields, product-card
├── lib/             # reglas puras (*.ts) y acceso a datos (*.server.ts)
├── routes/          # una pantalla del panel por archivo
└── styles/          # un CSS por pantalla del panel
migrations/          # 0002_catalogo.sql
scripts/             # enlace-admin.mjs, seeds locales
tests/
├── unit/            # reglas y datos, contra D1 en memoria
└── *.spec.ts        # recorridos, capturas y accesibilidad, un archivo por historia
```

**Structure Decision**: se mantiene la estructura de la cáscara. Cada historia
tiene sus propios archivos de datos, estilos y tests, para que dos PRs en
paralelo no toquen lo mismo.

## Complexity Tracking

Sin violaciones que justificar.
