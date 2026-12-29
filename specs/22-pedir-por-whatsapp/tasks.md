# Tasks: Pedir por WhatsApp

**Input**: Design documents from `specs/22-pedir-por-whatsapp/`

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

- [ ] T001 [P] Escribir los tests de las reglas de contacto en `tests/unit/contact-rules.test.ts`: las formas de WhatsApp, Instagram y correo de `data-model.md`, un dato vacío queda nulo, y un error por campo (FR-002)
- [ ] T002 Implementar las reglas en `app/lib/contact-rules.ts`
- [ ] T003 [P] Escribir los tests de datos en `tests/unit/contact.test.ts`: nace con los tres datos en nulo, guardar y volver a leer, borrar uno sin tocar los otros, y no admite una segunda fila (FR-001)
- [ ] T004 Crear `migrations/0003_contacto.sql` e implementar leer y guardar en `app/lib/contact.server.ts`
- [ ] T005 Agregar un contacto ficticio a la base de los e2e en `tests/support/datos-e2e.sql`

**Checkpoint**: el contacto se guarda y se lee; ninguna pantalla cambia

---

## Phase 3: User Story 1 - Configurar los datos de contacto (Priority: P1) 🎯 MVP

**Goal**: la administradora cambia WhatsApp, Instagram y correo, y la tienda los enlaza

**Independent Test**: guardar los tres datos, verlos en la tienda, cambiarlos y ver el cambio

### Tests for User Story 1

- [ ] T006 [US1] Escribir los recorridos y las capturas en `tests/contact.spec.ts`, en serie y con `@cambia`: guardar y ver el pie, cambiar, borrar un dato, borrar los tres, errores que conservan lo escrito, sin conexión, sesión vencida, aviso de que falta el WhatsApp y la franja de arriba sin WhatsApp (FR-001, FR-003, FR-004, FR-016)

### Implementation for User Story 1

- [ ] T007 [US1] Crear la pantalla en `app/routes/admin-contact.tsx` y `app/styles/contact.css`, y registrarla en `app/routes.ts`
- [ ] T008 [US1] Agregar «Contacto» al menú en `app/components/admin-shell.tsx`
- [ ] T009 [US1] Mostrar en `app/routes/admin-products.tsx` el aviso de que falta el WhatsApp
- [ ] T010 [US1] Mostrar los enlaces en el pie con `app/components/store-contact.tsx`, y leer el contacto en `app/routes/store-layout.tsx`

**Checkpoint**: la tienda muestra un contacto que se cambia sin tocar código

---

## Phase 4: User Story 2 - Ver el detalle de un producto (Priority: P1)

**Goal**: cada producto tiene su página, con fotos, precio y disponibilidad

**Independent Test**: abrir un producto con varias fotos y descuento, y comprobar cada dato

### Tests for User Story 2

- [ ] T011 [P] [US2] Escribir los tests de lectura en `tests/unit/product-detail.test.ts`: trae sus fotos en orden; uno oculto, sin fotos o que no existe no se encuentra; hasta tres sugerencias visibles, primero las de su categoría y nunca él mismo (FR-005, FR-006, FR-007)
- [ ] T012 [P] [US2] Escribir los recorridos y las capturas en `tests/product-detail.spec.ts`: abrir desde la tienda, cambiar de foto con clic y teclado, descuento, por encargo, agotado, sin datos opcionales, una sola foto, sin sugerencias y producto que ya no está

### Implementation for User Story 2

- [ ] T013 [US2] Implementar la lectura en `app/lib/product-detail.server.ts`
- [ ] T014 [US2] Crear las fotos con sus miniaturas en `app/components/product-gallery.tsx`
- [ ] T015 [US2] Crear la página, como en `docs/mockups/producto.html`, en `app/routes/product.tsx` y `app/styles/product.css`, y registrarla en `app/routes.ts`
- [ ] T016 [US2] Enlazar cada tarjeta a su detalle en `app/components/product-card.tsx` y `app/routes/store.tsx`, sin enlace en la vista previa del panel

**Checkpoint**: el cliente ve y comparte cada producto

---

## Phase 5: User Story 3 - Armar el pedido (Priority: P1)

**Goal**: agregar productos, cambiar cantidades y ver el total vigente

**Independent Test**: agregar dos productos, cambiar una cantidad, quitar uno y comprobar el total

### Tests for User Story 3

- [ ] T017 [P] [US3] Escribir los tests del pedido en `tests/unit/order.test.ts`: agregar suma y no repite, cantidad entre 1 y 99, quitar, contenido dañado empieza vacío, y cruzar con los productos de hoy según `data-model.md` (FR-008, FR-010, FR-011, FR-012)
- [ ] T018 [P] [US3] Escribir los tests de los productos vigentes en `tests/unit/order-products.test.ts`: solo visibles con foto, ids que no son números, más de 300, y WhatsApp nulo
- [ ] T019 [P] [US3] Escribir los recorridos y las capturas en `tests/order.spec.ts`: agregar, contador, sumar, cambiar cantidad, quitar, vacío, volver a abrir, dos pestañas, navegador que no guarda, precio nuevo, no disponible, sin conexión y agotado sin botón (FR-009, FR-019)

### Implementation for User Story 3

- [ ] T020 [US3] Implementar las reglas del pedido en `app/lib/order.ts`
- [ ] T021 [US3] Implementar el almacén del navegador en `app/lib/use-order.ts`
- [ ] T022 [US3] Implementar los productos vigentes en `app/lib/order-products.server.ts` y `app/routes/order-products.ts`
- [ ] T023 [US3] Crear la cantidad en `app/components/quantity-field.tsx` y agregar el producto desde `app/routes/product.tsx`
- [ ] T024 [US3] Crear la línea y el resumen en `app/components/order-line.tsx` y `app/components/order-summary.tsx`
- [ ] T025 [US3] Crear la pantalla, como en `docs/mockups/pedido.html`, en `app/routes/order.tsx` y `app/styles/order.css`, y registrar las dos rutas en `app/routes.ts`
- [ ] T026 [US3] Mostrar «Mi pedido» con su contador en `app/routes/store-layout.tsx`

**Checkpoint**: el cliente arma un pedido con el total correcto

---

## Phase 6: User Story 4 - Enviar el pedido por WhatsApp (Priority: P1)

**Goal**: abrir WhatsApp con el pedido escrito para la tienda

**Independent Test**: con dos productos, enviarlo y comprobar el número y el texto

### Tests for User Story 4

- [ ] T027 [P] [US4] Escribir los tests del mensaje en `tests/unit/order-message.test.ts`: el texto de `contracts/rutas.md`, con y sin notas, por encargo, sin los no disponibles, y emojis, saltos de línea y signos que llegan iguales en la dirección (FR-015)
- [ ] T028 [P] [US4] Escribir los recorridos y las capturas en `tests/order-send.spec.ts`: enviar, muestra que cambia, datos que faltan, copiar, precio o disponibilidad que cambió al enviar, sin conexión, volver y vaciar, pedir ahora sin tocar el pedido, y ninguna solicitud a la tienda con datos del cliente (FR-013, FR-014, FR-017, FR-018)
- [ ] T029 [US4] Agregar a `tests/contact.spec.ts` los casos sin WhatsApp en «Mi pedido» y en el detalle, y el número nuevo después de cambiarlo (FR-016)

### Implementation for User Story 4

- [ ] T030 [US4] Implementar el mensaje y su dirección en `app/lib/order-message.ts`
- [ ] T031 [US4] Implementar comprobar y abrir WhatsApp en `app/lib/use-send-order.ts`
- [ ] T032 [US4] Crear los datos del cliente en `app/components/customer-fields.tsx` y la muestra en `app/components/message-preview.tsx`
- [ ] T033 [US4] Conectarlos en `app/routes/order.tsx` y `app/components/order-summary.tsx`, con vaciar el pedido
- [ ] T034 [US4] Agregar «Pedir ahora por WhatsApp» en `app/routes/product.tsx`

**Checkpoint**: un pedido llega completo al WhatsApp de la tienda

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T035 [P] Escribir en `tests/order-journey.spec.ts` el recorrido de `quickstart.md`, a 375 px, sin desplazamiento horizontal y sin enlaces al panel (SC-001, SC-002, SC-005, FR-020)
- [ ] T036 Explicar en `docs/PUBLICAR.md` cómo poner el contacto después de publicar, y poner al día `docs/brief.md` y `README.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational**: primero, bloquea todas las historias
- **Polish**: después de las cuatro historias

### User Story Dependencies

- **US1**: después de Foundational
- **US2**: después de US1, porque las dos registran rutas en `app/routes.ts`
- **US3**: después de US2, porque agrega desde el detalle
- **US4**: después de US3, porque envía ese pedido

### Parallel Opportunities

- Las historias van en orden: comparten `app/routes.ts`, el marco de la tienda y el detalle
- Dentro de cada historia, las tareas de test marcadas [P]

---

## Implementation Strategy

### MVP First

Foundational, US1 y US2: la tienda muestra cada producto y cómo escribirle a la
tienda. US3 y US4 completan el pedido.

### Incremental Delivery

Cada historia se une y se puede publicar sola.
