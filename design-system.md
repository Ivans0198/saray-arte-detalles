# Design System: Saray Arte & Detalles

This file is the visual source of truth. With a mockup, the ui-reviewer
compares against the mockup; **without a mockup, it reviews against this
file**. Keep every rule concrete and verifiable. No "should look nice".

**Mockups live in `docs/mockups/`**, one image per screen, named after it
(`home.png`, `login.png`). That is where `write-ticket` points its `Mockup:`
field and where the ui-reviewer looks for its Mode A reference. If the project
has designs, the tokens below should have been extracted FROM them at
bootstrap. They are not decoration: they are what every UI ticket gets judged
against.

Customize the tokens below per project; the checklists rarely change.

## Tokens

### Color

Valores exactos, leídos del HTML del diseño (`docs/mockups/*.html`).

| Role                | Value     | Usage                                       |
| ------------------- | --------- | ------------------------------------------- |
| Primary             | `#D7261E` | Acción principal, precio, enlace activo     |
| Primary hover       | `#B81D16` | Hover del primario                          |
| Brown               | `#6B3418` | Títulos, enlaces, botón «Agregar», menú admin |
| WhatsApp            | `#0F7A40` | Solo botones de WhatsApp y «En existencia»  |
| Yellow              | `#F5B31B` | Etiquetas y números de paso                 |
| Background          | `#FFF6E9` | Fondo de la tienda                          |
| Background alt      | `#F8E7CF` | Secciones alternas, fondo de fotos          |
| Background admin    | `#F6F1EA` | Fondo del panel                             |
| Surface             | `#FFFFFF` | Tarjetas                                    |
| Text                | `#2A211B` | Texto y fondo del pie                       |
| Text secondary      | `#5E5048` | Párrafos                                    |
| Text meta           | `#6B5D52` | Categoría, lugar, precio anterior tachado   |
| Border              | `#D9CBB8` | Bordes de campos                            |

La franja de colores va bajo el encabezado y sobre el pie:
`#D7261E → #F28C1B 16% → #F5B31B 30% → #2E9E4F 46% → #1C8FB0 62% → #6A3FA0 78% → #E0177A`.

Rules: un solo color de acción principal; el verde de WhatsApp no se usa para otra cosa;
never place text on a background with contrast ratio below 4.5:1 (3:1 for
text ≥ 24px).

### Spacing

Scale: **4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px**. Every margin, padding and
gap must be a value from this scale. Same relationship = same spacing (all
cards in a grid share identical gaps; label-to-input distance is constant).

### Typography

- Fonts: **Lobster** (títulos, nombres de producto, botones) y **DM Sans**
  400/500/700 (lo demás). Las sirve el proyecto con `@fontsource`.
- Scale: 13 / 14 / 16 (body) / 18 / 19 / 24 / 30 / 36 / 46 / 64 px. Line height ≥ 1.5 for
  body, ≥ 1.2 for headings. Max ~70ch line length for reading text.
- Hierarchy by size + weight, never by color alone.

### Shape & elevation

- Border radius: tarjetas 20px, fotos 14px, campos 12px, botones y etiquetas
  999px. La foto de la portada lleva arco arriba.
- Max 2 elevation levels (e.g. card shadow + modal shadow).

## Mandatory component states

Every interactive component ships with ALL of: default, hover, focus-visible
(visible ring; never `outline: none` without replacement), active, disabled.
Every data view ships with: loading, empty (with helpful message + action),
error (with retry), and long-content (text 3× expected length must not break
layout).

## Responsive

Breakpoints to verify: **375px** (mobile), **768px** (tablet), **1440px**
(desktop). Rules: no horizontal scroll at any breakpoint; touch targets
≥ 44×44px on mobile; primary action reachable without scrolling on mobile
when feasible.

## Accessibility (hard requirements; axe-core enforces most)

- Contrast per the color rules above.
- Every input has a label; every image has alt; icon-only buttons have
  aria-label.
- Fully keyboard-navigable; logical tab order; focus trapped in modals.
- No information conveyed by color alone.

## Heuristic review questions (ui-reviewer, no-mockup mode)

1. Is there exactly ONE clear primary action per screen?
2. Do all spacings come from the scale, and do equal relationships have equal
   spacing?
3. Is everything that can be aligned actually aligned (edges, baselines)?
4. Is the visual hierarchy right? Is the most important element also the
   most prominent?
5. Do all mandatory states exist and look intentional?
6. At 375px: no overflow, no horizontal scroll, targets ≥ 44px?
7. Does any text truncate, overlap or escape its container with real-length
   content?
8. Would this screen look coherent placed next to the app's other screens
   (same tokens, same radius, same spacing rhythm)?
