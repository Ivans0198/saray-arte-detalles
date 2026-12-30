# Feature Specification: Portada y recorrer la tienda

**Feature Branch**: `spec-36`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "Portada completa: categorías, los más pedidos, pieza de la semana, cómo comprar y nosotros, con textos editables. Buscar, filtrar, ordenar y paginar la tienda. Formulario de contacto y sus mensajes en el panel."

## Clarifications

### Session 2026-12-29

Propuestas por el agente y aprobadas por la persona el 2026-12-30.

- Q: ¿Cómo se decide qué sale en «Los más pedidos», si la tienda no guarda los pedidos? → A: Lo elige la administradora en cada producto, hasta cuatro.
- Q: ¿Qué muestra «Explora por categoría», si el diseño mezcla categorías y lugares? → A: Las categorías reales de la tienda que tengan productos, con la foto de uno de ellos. Así no hay nada que mantener a mano.
- Q: ¿Qué textos cambia la administradora? → A: La bienvenida de la portada, «Nosotros» y «Envíos y cambios». Los demás son fijos.
- Q: ¿Adónde llegan los mensajes del formulario? → A: Al panel, en «Mensajes». No se envía ningún correo; el panel muestra cuántos hay sin leer.
- Q: ¿Qué se hace con los datos de quien escribe? → A: Solo se usan para responder. La persona lo autoriza al enviar, y la administradora puede eliminar cada mensaje.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Encontrar un producto en la tienda (Priority: P1)

El cliente busca por texto, filtra por categoría y lugar, ordena por precio y
pasa de página.

**Why this priority**: con el catálogo real, una sola lista larga no sirve para encontrar nada.

**Independent Test**: con más de doce productos, combinar una búsqueda, una categoría y un lugar, ordenar y pasar de página.

**Acceptance Scenarios**:

1. **Given** la tienda, **When** el cliente busca «guatape», **Then** ve los productos que llevan esa palabra en el nombre, la categoría o el lugar, sin importar tildes ni mayúsculas.
2. **Given** la tienda, **When** marca dos categorías y un lugar, **Then** ve los productos de cualquiera de esas categorías que sean de ese lugar, y cuántos son.
3. **Given** una lista, **When** la ordena por menor precio, **Then** el orden usa lo que paga el cliente, con su descuento.
4. **Given** más de doce productos, **When** pasa a la página 2, **Then** ve los siguientes y conserva la búsqueda, los filtros y el orden.
5. **Given** una búsqueda sin resultados, **When** la hace, **Then** ve que no hay productos así y cómo quitar los filtros.
6. **Given** una lista filtrada, **When** abre un producto y vuelve, o comparte la dirección, **Then** la lista sigue igual.
7. **Given** un celular, **When** abre la tienda, **Then** los productos se ven sin pasar antes por todos los filtros, que se abren con un botón.

---

### User Story 2 - Agregar al pedido desde la lista (Priority: P2)

El cliente agrega un producto desde su tarjeta, sin abrir su página.

**Why this priority**: acorta el camino del que ya sabe qué quiere.

**Independent Test**: agregar un producto desde la tienda y ver el contador del encabezado.

**Acceptance Scenarios**:

1. **Given** un producto disponible, **When** pulsa «Agregar» en su tarjeta, **Then** se suma una unidad, ve que se agregó y sigue en la misma lista.
2. **Given** un producto agotado, **When** ve su tarjeta, **Then** dice que está agotado y no tiene «Agregar».

---

### User Story 3 - Conocer la tienda en la portada (Priority: P1)

El cliente ve qué vende la tienda, cómo se compra y quién está detrás.

**Why this priority**: es la primera pantalla y hoy solo tiene una sección.

**Independent Test**: recorrer la portada, llegar a una categoría filtrada y volver a «Nosotros» desde otra pantalla.

**Acceptance Scenarios**:

1. **Given** la portada, **When** el cliente la recorre, **Then** ve la bienvenida, las ventajas, las categorías, los más pedidos, cómo comprar, «Nosotros» y el contacto.
2. **Given** una categoría en la portada, **When** la toca, **Then** llega a la tienda con esa categoría filtrada.
3. **Given** un producto destacado que se oculta, se elimina o se queda sin foto, **When** alguien abre la portada, **Then** ese producto no sale y la portada no deja huecos.
4. **Given** que no hay ningún producto destacado, **When** alguien abre la portada, **Then** la sección no aparece.
5. **Given** cualquier pantalla de la tienda, **When** pulsa «Nosotros» o «Contacto» en el encabezado, **Then** llega a esa parte de la portada.

---

### User Story 4 - Elegir los destacados (Priority: P2)

La administradora elige la pieza de la semana y los más pedidos desde el
formulario de cada producto.

**Why this priority**: la portada ya muestra los del diseño; esto permite cambiarlos.

**Independent Test**: elegir otra pieza de la semana y un más pedido en el panel, y verlos en la portada.

**Acceptance Scenarios**:

1. **Given** el formulario de un producto, **When** la administradora lo marca como pieza de la semana, **Then** sale en la portada con su foto y su precio, y reemplaza al anterior.
2. **Given** un producto, **When** lo marca en «Los más pedidos», **Then** sale en esa sección de la portada.
3. **Given** cuatro productos en «Los más pedidos», **When** intenta marcar otro, **Then** no se guarda y ve cuáles son los cuatro.

---

### User Story 5 - Cambiar los textos (Priority: P2)

La administradora cambia los textos de la portada y escribe los envíos y
cambios desde el panel.

**Why this priority**: la tienda ya funciona con los textos del diseño; esto evita depender de alguien técnico.

**Independent Test**: cambiar el título de la portada y verlo en la tienda.

**Acceptance Scenarios**:

1. **Given** «Portada y textos», **When** cambia un texto y guarda, **Then** se ve igual en la tienda, con sus saltos de línea.
2. **Given** un texto de la portada vacío, **When** guarda, **Then** no se guarda y el campo dice qué falta.
3. **Given** «Envíos y cambios» vacío, **When** alguien mira la tienda, **Then** no hay enlace a esa página. Al escribirlo, el enlace sale en el pie.
4. **Given** una persona sin sesión, **When** abre la pantalla de textos, **Then** llega a la pantalla de ingreso.
5. **Given** cambios sin guardar, **When** se corta la conexión al guardar, **Then** ve que no se guardó y no pierde lo escrito.

---

### User Story 6 - Escribirle a la tienda (Priority: P2)

El cliente deja un mensaje desde la portada. La administradora lo lee en el
panel y lo elimina cuando termina.

**Why this priority**: sirve para encargos y pedidos de empresas; para comprar ya está WhatsApp.

**Independent Test**: enviar un mensaje, verlo sin leer en el panel, abrirlo y eliminarlo.

**Acceptance Scenarios**:

1. **Given** el formulario completo y la autorización marcada, **When** lo envía, **Then** ve que llegó, y la administradora lo encuentra sin leer.
2. **Given** un dato que falta o no sirve para responder, **When** intenta enviar, **Then** no se envía, el campo dice qué corregir y no pierde lo escrito.
3. **Given** mensajes sin leer, **When** la administradora entra al panel, **Then** el menú muestra cuántos hay.
4. **Given** un mensaje, **When** lo abre, **Then** queda como leído y ve cómo responder: por WhatsApp o por correo, según lo que dejó la persona.
5. **Given** un mensaje, **When** lo elimina y confirma, **Then** desaparece con todos sus datos.
6. **Given** muchos envíos seguidos desde el mismo lugar, **When** llega otro, **Then** no se guarda y ve que puede escribir por WhatsApp o intentar más tarde.
7. **Given** que se corta la conexión, **When** envía, **Then** ve que no llegó y puede reintentar.

### Edge Cases

- Una búsqueda con signos o muy larga: no falla.
- Una dirección con un filtro, un orden o una página que no existe: muestra lo que sí entiende.
- La categoría de un filtro compartido ya se eliminó: se ignora.
- La última página queda vacía porque se ocultaron productos: muestra la última que tiene.
- Dos pestañas del panel marcan piezas de la semana distintas: queda una sola, la última.
- Un mensaje con enlaces o código: se ve como texto.
- El mismo mensaje se envía dos veces por un doble toque: llega una vez.
- La tienda no tiene WhatsApp: los botones de la portada y de la tienda que lo abren no aparecen.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: El cliente MUST poder combinar una búsqueda, varias categorías y un lugar. La búsqueda MUST ignorar tildes y mayúsculas.
- **FR-002**: El cliente MUST poder ordenar por destacados, menor precio, mayor precio y más nuevos. El precio es el vigente, con su descuento.
- **FR-003**: La lista MUST tener páginas de doce productos y decir cuántos hay en total.
- **FR-004**: La búsqueda, los filtros, el orden y la página MUST ir en la dirección, para volver y compartir.
- **FR-005**: La tienda MUST ofrecer solo las categorías y los lugares que tienen productos visibles.
- **FR-006**: El cliente MUST poder agregar una unidad de un producto disponible desde su tarjeta. Uno agotado MUST NOT poder agregarse y MUST decirlo.
- **FR-007**: La portada MUST mostrar la bienvenida, las ventajas, las categorías, los más pedidos, cómo comprar, «Nosotros» y el contacto.
- **FR-008**: La administradora MUST poder marcar una pieza de la semana y hasta cuatro más pedidos.
- **FR-009**: Un producto oculto, eliminado o sin foto MUST NOT salir en la portada, y una sección sin productos MUST NOT aparecer.
- **FR-010**: La administradora MUST poder cambiar los textos de la bienvenida, de «Nosotros» y de «Envíos y cambios», y nadie sin sesión MUST poder hacerlo.
- **FR-011**: «Envíos y cambios» MUST tener su página y su enlace solo cuando tiene texto.
- **FR-012**: El formulario MUST pedir nombre, un correo o WhatsApp válido, el tema, el mensaje y la autorización para usar esos datos.
- **FR-013**: Los mensajes MUST verse solo con sesión, y la administradora MUST poder eliminarlos por completo.
- **FR-014**: El sistema MUST limitar los envíos repetidos del formulario.
- **FR-015**: El panel MUST mostrar cuántos mensajes hay sin leer.
- **FR-016**: Los botones que abren WhatsApp MUST aparecer solo si la tienda tiene un número.
- **FR-017**: La tienda MUST NOT mostrar enlaces al panel.
- **FR-018**: Las pantallas MUST funcionar en celular, tablet y escritorio, y solo con teclado. La búsqueda y los filtros MUST funcionar sin JavaScript.

### Key Entities

- **Destacados**: qué producto es la pieza de la semana y cuáles son los más pedidos.
- **Textos de la tienda**: bienvenida, «Nosotros» y «Envíos y cambios».
- **Mensaje**: nombre, correo o WhatsApp, tema, texto, fecha y si ya se leyó. Vive hasta que la administradora lo elimina.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Un cliente encuentra un producto que conoce entre 100 en menos de 30 segundos, desde el celular.
- **SC-002**: La administradora cambia la pieza de la semana en menos de 1 minuto, sin ayuda.
- **SC-003**: Todos los mensajes que la tienda dice haber recibido están en el panel.
- **SC-004**: Ningún dato de un mensaje se puede ver sin sesión, ni queda guardado después de eliminarlo desde el panel.
- **SC-005**: Ninguna pantalla nueva tiene desplazamiento horizontal a 375, 768 y 1440 px, ni fallas de accesibilidad en la revisión automática.

## Assumptions

- La tienda no guarda pedidos, así que no puede contar cuáles son los más pedidos.
- «Destacados» pone primero la pieza de la semana y los más pedidos, y después los más nuevos.
- La foto grande de la portada es la de la pieza de la semana. Sin una, queda la del diseño.
- La foto de «Nosotros» es la del diseño y no se cambia desde el panel.
- Los textos empiezan con los del diseño. «Envíos y cambios» empieza vacío, porque el diseño no lo trae.
- Las copias de seguridad de la base pueden conservar un mensaje eliminado hasta que vencen.
- El texto de la autorización es una propuesta. Quien responde por la tienda debe revisarlo.
