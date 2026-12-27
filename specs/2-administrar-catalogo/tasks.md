# Tasks: Administrar el catálogo

**Input**: Design documents from `specs/2-administrar-catalogo/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/rutas.md, quickstart.md

**Tests**: obligatorios (constitución, principio I). Se escriben primero y se ven fallar.

**Organization**: agrupadas por historia, para construir y probar cada una sola.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: puede ir en paralelo (otros archivos, sin dependencias)
- **[Story]**: la historia de `spec.md` a la que pertenece

---

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Agregar el bucket R2 `saray-fotos` con el binding `FOTOS` en `wrangler.jsonc`

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia empieza antes de cerrar esta fase

- [ ] T002 Escribir los tests de la migración en `tests/unit/migration.test.ts`: con los 12 productos de hoy cargados antes de migrar, se conservan nombre, precio, descuento, visibilidad y foto; se crean las 4 categorías; una categoría con productos no se puede borrar; se rechaza un descuento igual o mayor que el precio (FR-008, FR-019)
- [ ] T003 Crear `migrations/0002_catalogo.sql` con `categories`, `products`, `product_photos`, `admins` y `admin_links` según `data-model.md`, y adaptar `seeds/ejemplo.sql` a las tablas nuevas
- [ ] T004 [P] Escribir los tests de las reglas de producto en `tests/unit/product-rules.test.ts`: «18.000» vale 18000; precio entero mayor que 0; descuento menor que el precio; nombre de 1 a 120 caracteres; descripción hasta 1.000; material y medidas hasta 120; lugar, disponibilidad y etiqueta dentro de sus listas; errores por campo (FR-009, FR-010, FR-011)
- [ ] T005 Implementar las reglas y los tipos de producto en `app/lib/product-rules.ts`
- [ ] T006 [P] Escribir los tests de texto en `tests/unit/text.test.ts`: clave sin tildes, mayúsculas ni espacios extra; dirección a partir del nombre, con `-2` si se repite
- [ ] T007 Implementar la clave y la dirección en `app/lib/text.ts`
- [ ] T008 Ampliar los tests de lectura en `tests/unit/products.test.ts`: categoría por su nombre actual, foto principal en posición 0, un producto visible sin fotos no sale en la tienda y sí en el panel (FR-015)
- [ ] T009 Adaptar `app/lib/products.server.ts` a las tablas nuevas y usar sus datos en `app/routes/store.tsx`
- [ ] T010 [P] Escribir los tests de las fotos subidas en `tests/unit/media.test.ts`: una foto de R2 sale con su tipo y caché permanente; una clave que no existe da 404
- [ ] T011 Implementar la ruta `/media/:key` en `app/routes/media.ts` y registrarla en `app/routes.ts`
- [ ] T012 Escribir los recorridos y las capturas del marco del panel en `tests/admin.spec.ts`: menú en 375, 768 y 1440 px, producto actual marcado, uso solo con teclado y sin sesión a ingresar (FR-004, FR-018)
- [ ] T013 Implementar el marco del panel con su menú, como en `docs/mockups/admin-productos.html`, en `app/components/admin-shell.tsx` y `app/styles/admin.css`, y usarlo en `app/routes/admin-products.tsx`

**Checkpoint**: la tienda y el panel muestran lo mismo que antes, sobre las tablas nuevas

---

## Phase 3: User Story 1 - Entrar al panel con cuenta propia (Priority: P1) 🎯 MVP

**Goal**: la administradora activa su cuenta con un enlace, cambia su contraseña y la recupera

**Independent Test**: activar una cuenta nueva, cerrar sesión y volver a entrar

### Tests for User Story 1

- [ ] T014 [P] [US1] Escribir los tests de cuenta en `tests/unit/account.test.ts`: el enlace sirve una vez y vence a las 24 horas; uno nuevo anula el anterior; solo se guarda su hash; contraseña de 12 caracteres o más; cambiarla exige la actual e invalida las otras sesiones (FR-001, FR-002, FR-003)
- [ ] T015 [P] [US1] Escribir los recorridos y las capturas en `tests/account.spec.ts`: activar, enlace vencido o usado, contraseña corta, cambiar la contraseña, límite de intentos al activar, y `volver` solo dentro de `/admin` (FR-005)

### Implementation for User Story 1

- [ ] T016 [US1] Implementar enlaces y cambio de contraseña en `app/lib/account.server.ts`
- [ ] T017 [US1] Llevar `session_version` en la sesión y `volver` al ingresar, en `app/lib/auth.server.ts` y `app/routes/admin-login.tsx`
- [ ] T018 [US1] Crear la pantalla de activación en `app/routes/admin-activate.tsx`
- [ ] T019 [US1] Crear la pantalla de cambiar contraseña en `app/routes/admin-account.tsx`, con su enlace en `app/components/admin-shell.tsx`
- [ ] T020 [US1] Registrar las dos rutas en `app/routes.ts`
- [ ] T021 [US1] Crear el comando `admin:enlace` en `scripts/enlace-admin.mjs` con la opción `--remoto`, quitar `scripts/crear-admin.mjs` y actualizar `package.json`
- [ ] T022 [US1] Explicar cómo generar un enlace en `docs/PUBLICAR.md`, `docs/DEMO.md` y `README.md`

**Checkpoint**: la administradora entra a la tienda publicada con su propia contraseña

---

## Phase 4: User Story 2 - Crear y editar productos con su precio (Priority: P1)

**Goal**: crear y editar productos con precio, descuento y disponibilidad

**Independent Test**: crear un producto, ponerle un descuento y quitárselo, y ver cada cambio en la tienda

### Tests for User Story 2

- [ ] T023 [P] [US2] Escribir los tests de guardado en `tests/unit/product-save.test.ts`: crear oculto y con dirección única; dos envíos con el mismo `submission_id` crean uno; editar sube `version`; una `version` vieja se rechaza; quitar el descuento lo deja en nulo (FR-006, FR-007)
- [ ] T024 [P] [US2] Escribir los tests del borrador en `tests/unit/product-draft.test.ts`: se guarda, se restaura una vez y no se mezcla entre productos
- [ ] T025 [P] [US2] Escribir los recorridos y las capturas en `tests/product-form.spec.ts`: crear, editar, errores que conservan lo escrito, descuento visible en la tienda, salir sin guardar, vista previa, cambio desde otro dispositivo, sesión vencida, sin conexión, y agotado y por encargo en la tienda (FR-012, FR-020, FR-021)

### Implementation for User Story 2

- [ ] T026 [US2] Implementar crear y actualizar en `app/lib/product-save.server.ts`
- [ ] T027 [US2] Implementar el borrador en `app/lib/product-draft.ts`
- [ ] T028 [US2] Extraer la tarjeta de la tienda a `app/components/product-card.tsx`, con la disponibilidad marcada, y usarla en `app/routes/store.tsx`
- [ ] T029 [US2] Crear el formulario con su vista previa, como en `docs/mockups/admin-editar.html`, en `app/components/product-form.tsx` y `app/styles/product-form.css`
- [ ] T030 [US2] Crear la pantalla de producto nuevo en `app/routes/admin-product-new.tsx`
- [ ] T031 [US2] Crear la pantalla de editar en `app/routes/admin-product-edit.tsx`
- [ ] T032 [US2] Registrar las rutas en `app/routes.ts` y enlazar «Nuevo producto» y «Editar» desde `app/routes/admin-products.tsx`

**Checkpoint**: los productos y los precios se mantienen sin ayuda técnica

---

## Phase 5: User Story 3 - Encontrar, ocultar y mostrar productos (Priority: P2)

**Goal**: buscar, filtrar y cambiar la visibilidad desde la lista

**Independent Test**: buscar un producto, ocultarlo y comprobar que no está en la tienda

### Tests for User Story 3

- [ ] T033 [P] [US3] Escribir los tests de lista en `tests/unit/product-list.test.ts`: buscar sin tildes ni mayúsculas, filtrar por categoría, contar publicados, agotados y ocultos según `data-model.md`, y rechazar mostrar un producto sin fotos (FR-013, FR-015)
- [ ] T034 [P] [US3] Escribir los recorridos y las capturas en `tests/product-list.spec.ts`: buscar, filtrar, sin resultados con cómo quitar los filtros, ocultar y mostrar

### Implementation for User Story 3

- [ ] T035 [US3] Implementar el filtro, los contadores y la visibilidad en `app/lib/product-list.server.ts`
- [ ] T036 [US3] Crear los filtros y los contadores en `app/components/product-filters.tsx` y `app/styles/product-list.css`
- [ ] T037 [US3] Usarlos en `app/routes/admin-products.tsx`, con el control de visible en cada fila

**Checkpoint**: la administradora encuentra y oculta un producto en segundos

---

## Phase 6: User Story 4 - Gestionar las fotos de un producto (Priority: P2)

**Goal**: subir, ordenar y quitar fotos desde el celular

**Independent Test**: subir dos fotos, cambiar la principal y ver el cambio en la tienda

### Tests for User Story 4

- [ ] T038 [P] [US4] Escribir los tests de fotos en `tests/unit/product-photos.test.ts`: aceptar JPG, PNG y WebP por sus primeros bytes; rechazar otro archivo o más de 10 MB; máximo 8; guardar el orden; quitar una borra su archivo de R2; quitar la última de un producto visible se rechaza; si falla el guardado no quedan archivos sueltos (FR-014)
- [ ] T039 [P] [US4] Escribir los recorridos y las capturas en `tests/product-photos.spec.ts`: subir, ordenar con botones y con teclado, quitar, archivo rechazado, HEIC que no se puede abrir y foto principal en la tienda

### Implementation for User Story 4

- [ ] T040 [US4] Implementar validar, guardar, ordenar y borrar fotos en `app/lib/product-photos.server.ts`
- [ ] T041 [US4] Implementar la reducción a 1600 px y a JPEG en el navegador en `app/lib/resize-photo.ts`
- [ ] T042 [US4] Crear el campo de fotos con botones de orden en `app/components/photo-fields.tsx` y `app/styles/photo-fields.css`
- [ ] T043 [US4] Conectarlo en `app/components/product-form.tsx`, `app/routes/admin-product-new.tsx` y `app/routes/admin-product-edit.tsx`

**Checkpoint**: un producto nuevo se publica con sus propias fotos

---

## Phase 7: User Story 5 - Gestionar las categorías (Priority: P3)

**Goal**: agregar, renombrar, ordenar y eliminar categorías

**Independent Test**: crear una categoría, asignarla a un producto y verla en la tienda

### Tests for User Story 5

- [ ] T044 [P] [US5] Escribir los tests de categorías en `tests/unit/categories.test.ts`: nombre de 1 a 40 caracteres, «imanes» repite «Imanes», renombrar, mover, y no eliminar una con productos (FR-016)
- [ ] T045 [P] [US5] Escribir los recorridos y las capturas en `tests/categories.spec.ts`: crear y usarla en un producto, renombrar, ordenar con teclado, eliminar con confirmación y el aviso de cuántos productos mover (FR-017)

### Implementation for User Story 5

- [ ] T046 [US5] Implementar las operaciones en `app/lib/categories.server.ts`
- [ ] T047 [US5] Crear la pantalla en `app/routes/admin-categories.tsx` y `app/styles/categories.css`
- [ ] T048 [US5] Registrar la ruta en `app/routes.ts` y su enlace en `app/components/admin-shell.tsx`

**Checkpoint**: las categorías se mantienen sin tocar código

---

## Phase 8: User Story 6 - Eliminar un producto (Priority: P3)

**Goal**: eliminar un producto con confirmación

**Independent Test**: eliminar un producto y comprobar que no está en el panel ni en la tienda

### Tests for User Story 6

- [ ] T049 [P] [US6] Escribir los tests de borrado en `tests/unit/product-delete.test.ts`: borra el producto, sus filas de fotos y sus archivos de R2; no toca `/fotos/…`; uno que ya no existe responde que no existe
- [ ] T050 [P] [US6] Escribir los recorridos y las capturas en `tests/product-delete.spec.ts`: el mensaje nombra el producto, avisa que no se deshace y ofrece ocultarlo; cancelar no cambia nada; aceptar lo quita del panel y de la tienda (FR-017)

### Implementation for User Story 6

- [ ] T051 [US6] Implementar el borrado en `app/lib/product-delete.server.ts`
- [ ] T052 [US6] Crear el diálogo de confirmación en `app/components/delete-product.tsx` y `app/styles/delete-product.css`
- [ ] T053 [US6] Conectarlo en `app/routes/admin-product-edit.tsx`

**Checkpoint**: las seis historias funcionan por separado

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T054 [P] Escribir en `tests/catalog-journey.spec.ts` el recorrido completo de `quickstart.md`, a 375 px y sin desplazamiento horizontal (SC-004, SC-005)
- [ ] T055 [P] Comprobar en `tests/unit/catalog-scale.test.ts` que la lista del panel responde en menos de 1 segundo con 300 productos
- [ ] T056 Documentar en `docs/PUBLICAR.md` cómo activar R2, crear el bucket `saray-fotos` y publicar la épica

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup y Foundational**: primero, bloquean todas las historias
- **Polish**: después de las seis historias

### User Story Dependencies

- **US1**: después de Foundational
- **US2**: después de US1, porque las dos registran rutas en `app/routes.ts` y usan el ingreso con `volver`
- **US3**: después de US2, porque las dos cambian `app/routes/admin-products.tsx`
- **US4**: después de US2, porque amplía su formulario
- **US5**: después de US2, porque las dos registran rutas en `app/routes.ts`
- **US6**: después de US4, porque borra las fotos y las dos cambian la pantalla de editar

### Parallel Opportunities

- US3, US4 y US5 pueden ir en paralelo después de US2: no comparten archivos
- Dentro de cada historia, las tareas de test marcadas [P]

---

## Parallel Example: después de US2

```bash
Task: "US3: buscar, filtrar y ocultar en la lista"
Task: "US4: fotos en el formulario"
Task: "US5: pantalla de categorías"
```

---

## Implementation Strategy

### MVP First

Foundational, US1 y US2. Con eso la administradora entra a la tienda publicada
y mantiene los precios.

### Incremental Delivery

Cada historia se une y se puede publicar sola. US4 necesita R2 activo en la
cuenta de Cloudflare antes de publicarse.
