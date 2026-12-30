# Tasks: Portada y recorrer la tienda

**Input**: Design documents from `specs/36-portada-y-tienda/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/rutas.md, quickstart.md

**Tests**: obligatorios (constitución, principio I). Se escriben primero y se ven fallar.

**Organization**: agrupadas por historia, para construir y probar cada una sola.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: puede ir en paralelo (otros archivos, sin dependencias)
- **[Story]**: la historia de `spec.md` a la que pertenece

---

## Phase 1: Setup (Shared Infrastructure)

Sin tareas: el proyecto ya está montado.

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: ninguna historia empieza antes de cerrar esta fase

- [ ] T001 [P] Escribir los tests de la migración en `tests/unit/migration-home.test.ts`: conserva los productos, marca los destacados del diseño, funciona si no existen, no admite dos piezas de la semana ni una segunda fila de textos (FR-008, FR-010)
- [ ] T002 [P] Escribir los tests de destacados en `tests/unit/highlights.test.ts`: pieza de la semana y más pedidos visibles y con foto, y listas vacías (FR-009)
- [ ] T003 [P] Escribir los tests de textos en `tests/unit/store-texts.test.ts`: reglas y límites de `data-model.md`, un error por campo, guardar y volver a leer, y saltos de línea (FR-010)
- [ ] T004 Crear `migrations/0004_portada.sql`
- [ ] T005 Implementar la lectura de destacados en `app/lib/highlights.server.ts`
- [ ] T006 Implementar las reglas en `app/lib/store-text-rules.ts` y los datos en `app/lib/store-texts.server.ts`

**Checkpoint**: los datos existen; ninguna pantalla cambia

---

## Phase 3: User Story 1 - Encontrar un producto en la tienda (Priority: P1) 🎯 MVP

**Goal**: buscar, filtrar, ordenar y pasar de página

**Independent Test**: con más de doce productos, combinar una búsqueda, una categoría y un lugar, ordenar y pasar de página

### Tests for User Story 1

- [ ] T007 [P] [US1] Escribir los tests de la búsqueda en `tests/unit/store-query.test.ts`: leer y escribir la dirección, valores que no se entienden, tildes, varias palabras, combinar filtros, los cuatro órdenes con descuento, páginas, página que ya no existe, y categorías y lugares con productos (FR-001 a FR-005)
- [ ] T008 [P] [US1] Escribir los recorridos y las capturas en `tests/store-search.spec.ts`: cada escenario, sin resultados, sin JavaScript, teclado, filtros del celular, volver desde un producto y dirección compartida (FR-018)

### Implementation for User Story 1

- [ ] T009 [US1] Implementar las reglas en `app/lib/store-query.ts`
- [ ] T010 [US1] Crear los filtros en `app/components/store-filters.tsx` y las páginas en `app/components/pagination.tsx`
- [ ] T011 [US1] Conectar la pantalla, como en `docs/mockups/tienda.html`, en `app/routes/store.tsx` y `app/styles/store.css`, con el aviso de encargos solo si hay WhatsApp (FR-016)

**Checkpoint**: el cliente encuentra lo que busca

---

## Phase 4: User Story 2 - Agregar al pedido desde la lista (Priority: P2)

**Goal**: sumar una unidad sin abrir el producto

**Independent Test**: agregar un producto desde la tienda y ver el contador del encabezado

### Tests for User Story 2

- [ ] T012 [US2] Escribir los recorridos y las capturas en `tests/store-add.spec.ts`: agregar, agregar dos veces, seguir en la misma lista filtrada, aviso para lector de pantalla, por encargo, agotado sin botón y vista previa del panel sin botón (FR-006)

### Implementation for User Story 2

- [ ] T013 [US2] Crear el botón y su aviso en `app/components/add-one.tsx`
- [ ] T014 [US2] Mostrarlo en `app/components/product-card.tsx` y `app/routes/store.tsx`

**Checkpoint**: la tienda permite armar el pedido desde la lista

---

## Phase 5: User Story 3 - Conocer la tienda en la portada (Priority: P1)

**Goal**: la portada completa del diseño, con datos reales

**Independent Test**: recorrer la portada, llegar a una categoría filtrada y volver a «Nosotros» desde otra pantalla

### Tests for User Story 3

- [ ] T015 [P] [US3] Escribir los tests de las categorías con foto en `tests/unit/home-categories.test.ts`: solo con productos visibles, en el orden del panel y con la foto de su primer producto
- [ ] T016 [P] [US3] Escribir los recorridos y las capturas en `tests/home.spec.ts`: portada completa y cada sección, sin destacados, sin WhatsApp, sin categorías, categoría filtrada, «Nosotros» y «Contacto» desde otra pantalla, y menú del celular con teclado (FR-007, FR-009, FR-016, FR-017)

### Implementation for User Story 3

- [ ] T017 [US3] Implementar las categorías con foto en `app/lib/home-categories.server.ts`
- [ ] T018 [US3] Crear la bienvenida con la pieza de la semana en `app/components/home-welcome.tsx`, y las categorías y los más pedidos en `app/components/home-products.tsx`
- [ ] T019 [US3] Crear las ventajas, cómo comprar, «Nosotros» y el contacto en `app/components/home-story.tsx`
- [ ] T020 [US3] Conectar la portada, como en `docs/mockups/inicio.html`, en `app/routes/home.tsx` y `app/styles/home.css`
- [ ] T021 [US3] Agregar «Nosotros» y «Contacto» al encabezado, con el menú del celular, en `app/components/store-menu.tsx` y `app/routes/store-layout.tsx`

**Checkpoint**: la portada presenta la tienda

---

## Phase 6: User Story 4 - Elegir los destacados (Priority: P2)

**Goal**: la administradora decide qué sale en la portada

**Independent Test**: elegir otra pieza de la semana y un más pedido en el panel, y verlos en la portada

### Tests for User Story 4

- [ ] T022 [P] [US4] Escribir los tests de guardar en `tests/unit/save-highlights.test.ts`: una sola pieza de la semana, la anterior sube de versión, el quinto más pedido se rechaza con los cuatro nombres, volver a guardar uno de los cuatro, y crear uno ya destacado (FR-008)
- [ ] T023 [P] [US4] Escribir los recorridos y las capturas en `tests/highlights.spec.ts`, con `@cambia`: marcar, reemplazar, quitar, el quinto, y lo escrito que se conserva. Deja los destacados como estaban

### Implementation for User Story 4

- [ ] T024 [US4] Guardar los destacados en `app/lib/product-save.server.ts`, `app/lib/product-rules.ts` y `app/lib/product-input.ts`
- [ ] T025 [US4] Agregar «Dónde se muestra» en `app/components/product-form.tsx`, y conectarlo en `app/routes/admin-product-new.tsx` y `app/routes/admin-product-edit.tsx`

**Checkpoint**: la portada cambia desde el panel

---

## Phase 7: User Story 5 - Cambiar los textos (Priority: P2)

**Goal**: los textos de la tienda se cambian sin tocar código

**Independent Test**: cambiar el título de la portada y verlo en la tienda

### Tests for User Story 5

- [ ] T026 [US5] Escribir los recorridos y las capturas en `tests/store-texts.spec.ts`, en serie y con `@cambia`: guardar y ver la portada, errores que conservan lo escrito, sin conexión, sesión vencida, y envíos con texto y vacío. Deja los textos como estaban (FR-010, FR-011)

### Implementation for User Story 5

- [ ] T027 [US5] Crear la pantalla en `app/routes/admin-texts.tsx` y `app/styles/texts.css`, y agregarla al menú en `app/components/admin-shell.tsx`
- [ ] T028 [US5] Crear la página de envíos en `app/routes/shipping.tsx`, y registrar las dos rutas en `app/routes.ts`
- [ ] T029 [US5] Enlazar los envíos en el pie de `app/routes/store-layout.tsx`, solo si tienen texto

**Checkpoint**: la administradora mantiene los textos

---

## Phase 8: User Story 6 - Escribirle a la tienda (Priority: P2)

**Goal**: los mensajes llegan al panel y se pueden responder y eliminar

**Independent Test**: enviar un mensaje, verlo sin leer en el panel, abrirlo y eliminarlo

### Tests for User Story 6

- [ ] T030 [P] [US6] Escribir los tests de las reglas en `tests/unit/message-rules.test.ts`: cada campo de `data-model.md`, correo o WhatsApp, autorización, y la dirección para responder (FR-012)
- [ ] T031 [P] [US6] Escribir los tests de datos en `tests/unit/messages.test.ts`: guardar una vez el mismo envío, contar sin leer, marcar leído, páginas y eliminar (FR-013, FR-015)
- [ ] T032 [P] [US6] Escribir los recorridos y las capturas en `tests/messages.spec.ts`, con `@cambia`: enviar, errores que conservan lo escrito, límite, sin conexión, doble toque, sin JavaScript, contador, abrir, responder, eliminar, lista vacía y sin sesión (FR-012 a FR-015)

### Implementation for User Story 6

- [ ] T033 [US6] Implementar las reglas en `app/lib/message-rules.ts` y los datos en `app/lib/messages.server.ts`
- [ ] T034 [US6] Agregar el límite de envíos en `wrangler.jsonc` y `app/lib/auth.server.ts` (FR-014)
- [ ] T035 [US6] Crear el formulario en `app/components/contact-form.tsx`, y recibirlo en `app/routes/home.tsx`
- [ ] T036 [US6] Crear la lista y el mensaje en `app/routes/admin-messages.tsx`, `app/routes/admin-message.tsx` y `app/styles/messages.css`
- [ ] T037 [US6] Mostrar cuántos hay sin leer con `app/routes/admin-layout.tsx` y `app/components/admin-shell.tsx`, y registrar las rutas en `app/routes.ts`

**Checkpoint**: ningún mensaje se pierde ni se ve sin sesión

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T038 [P] Escribir en `tests/store-journey.spec.ts` el recorrido de `quickstart.md`, a 375 px, sin desplazamiento horizontal y sin enlaces al panel (SC-001, SC-002, SC-005, FR-017)
- [ ] T039 Comprobar el peso del Worker publicado, y poner al día `docs/PUBLICAR.md`, `docs/brief.md`, `README.md` y `CLAUDE.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational**: primero, bloquea todas las historias
- **Polish**: después de las seis historias

### User Story Dependencies

- **US1**: después de Foundational
- **US2**: después de US1, porque las dos cambian `app/routes/store.tsx`
- **US3**: después de US2, porque sus tarjetas llevan «Agregar» y sus categorías abren la tienda filtrada
- **US4**: después de US3, porque se comprueba en la portada
- **US5**: después de US4: las dos cambian el panel, y sus textos salen en la portada
- **US6**: después de US5, porque las dos registran rutas y cambian el menú del panel

### Parallel Opportunities

- Las historias van en orden: comparten la tienda, la portada y el panel
- Dentro de cada historia, las tareas de test marcadas [P]

---

## Implementation Strategy

### MVP First

Foundational, US1 y US2: el cliente encuentra un producto y lo agrega sin salir
de la lista. Después, la portada.

### Incremental Delivery

Cada historia se une y se puede publicar sola.
