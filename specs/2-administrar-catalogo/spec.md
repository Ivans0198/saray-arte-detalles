# Feature Specification: Administrar el catálogo

**Feature Branch**: `spec-2`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "La administradora entra a un panel con su propia cuenta y gestiona el catálogo: crea, edita, oculta y elimina productos, con sus precios, descuentos, existencia, fotos y categorías. El contenido debe ser fácil de gestionar para ella."

## Clarifications

### Session 2026-12-27

Respondidas por el agente por delegación de la persona, que las confirma o las
cambia antes de unir este pull request.

- Q: ¿Cómo activa su cuenta la administradora y cómo recupera la contraseña? → A: Con un enlace personal de un solo uso que vence a las 24 horas. Lo genera quien mantiene el proyecto y sirve para las dos cosas.
- Q: ¿Cuántas personas administran la tienda? → A: Una sola cuenta.
- Q: ¿Qué pasa en la tienda con un producto agotado o por encargo? → A: Se sigue viendo, con su disponibilidad marcada.
- Q: ¿Se puede recuperar un producto eliminado? → A: No. La confirmación lo dice y ofrece ocultarlo.
- Q: ¿Qué muestra «Vista previa»? → A: La tarjeta del producto como quedaría en la tienda, sin guardar.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Entrar al panel con cuenta propia (Priority: P1)

La administradora activa su cuenta, elige su contraseña y entra al panel desde
el celular o el computador. Nadie más conoce esa contraseña.

**Why this priority**: sin cuenta, nadie puede gestionar la tienda publicada.

**Independent Test**: activar una cuenta nueva, cerrar sesión y volver a entrar con la contraseña elegida.

**Acceptance Scenarios**:

1. **Given** un enlace de activación vigente, **When** la administradora lo abre y elige una contraseña de 12 caracteres o más, **Then** entra al panel y ve sus productos.
2. **Given** una cuenta activa, **When** escribe mal la contraseña, **Then** ve un mensaje que no dice si falló el correo o la contraseña, y sigue afuera.
3. **Given** una sesión abierta, **When** cambia su contraseña confirmando la actual, **Then** la nueva sirve, la anterior no, y las sesiones de otros dispositivos se cierran.
4. **Given** una persona sin sesión, **When** abre cualquier pantalla del panel, **Then** llega a la pantalla de ingreso.
5. **Given** un enlace ya usado o vencido, **When** lo abre, **Then** ve que no sirve y que debe pedir otro, y la contraseña no cambia.
6. **Given** una contraseña olvidada, **When** abre un enlace nuevo y elige otra, **Then** la anterior deja de servir y se cierran las sesiones abiertas.

---

### User Story 2 - Crear y editar productos con su precio (Priority: P1)

La administradora crea un producto o cambia uno que ya existe: nombre,
descripción, material, medidas, lugar, categoría, etiqueta, disponibilidad,
precio y, si quiere, un precio con descuento.

**Why this priority**: es el corazón del pedido: mantener productos y precios sin ayuda.

**Independent Test**: crear un producto, ponerle un descuento, quitárselo, y comprobar cada cambio en la tienda.

**Acceptance Scenarios**:

1. **Given** el formulario de producto nuevo, **When** guarda nombre, categoría, lugar y precio, **Then** el producto aparece en la lista del panel.
2. **Given** un producto visible de $18.000, **When** guarda un precio con descuento de $15.000, **Then** la tienda muestra $18.000 tachado y $15.000 al lado.
3. **Given** un producto con descuento, **When** borra el precio con descuento, **Then** la tienda muestra solo el precio.
4. **Given** el formulario, **When** escribe un descuento igual o mayor que el precio, **Then** no se guarda, el campo dice qué corregir y lo demás que escribió sigue ahí.
5. **Given** cambios sin guardar, **When** intenta salir de la pantalla, **Then** se le pregunta si quiere descartarlos.
6. **Given** un producto agotado, **When** alguien mira la tienda, **Then** lo ve marcado como «Agotado».
7. **Given** cambios sin guardar, **When** pulsa «Vista previa», **Then** ve la tarjeta como quedaría en la tienda, y la tienda no cambia.

---

### User Story 3 - Encontrar, ocultar y mostrar productos (Priority: P2)

La administradora encuentra un producto en la lista y decide si se ve en la
tienda, sin abrir el formulario.

**Why this priority**: es lo que hace a diario cuando algo se acaba o vuelve.

**Independent Test**: con el catálogo de ejemplo, buscar uno, ocultarlo y comprobar que ya no está en la tienda.

**Acceptance Scenarios**:

1. **Given** la lista, **When** busca «guacamaya», **Then** solo ve los productos cuyo nombre la contiene, sin importar tildes ni mayúsculas.
2. **Given** la lista, **When** elige una categoría, **Then** solo ve los de esa categoría.
3. **Given** un producto visible, **When** lo oculta desde la lista, **Then** sale de la tienda y sigue en el panel.
4. **Given** la lista, **When** la abre, **Then** ve cuántos productos hay publicados, agotados y ocultos.
5. **Given** una búsqueda sin resultados, **When** termina, **Then** ve un mensaje y cómo quitar los filtros.

---

### User Story 4 - Gestionar las fotos de un producto (Priority: P2)

La administradora sube fotos desde su celular, las ordena y quita las que no
sirven. La primera es la principal.

**Why this priority**: sin fotos propias no se pueden publicar productos nuevos.

**Independent Test**: subir dos fotos a un producto, cambiar cuál es la principal y ver el cambio en la tienda.

**Acceptance Scenarios**:

1. **Given** un producto, **When** sube una foto tomada con el celular, **Then** la ve en el formulario y, al guardar, en la tienda.
2. **Given** un producto con varias fotos, **When** cambia el orden, **Then** la primera es la que muestra la tienda.
3. **Given** un archivo que no es una imagen o pesa más de 10 MB, **When** lo sube, **Then** se rechaza con un mensaje que dice por qué.
4. **Given** el celular o solo el teclado, **When** ordena las fotos, **Then** puede hacerlo sin arrastrar.
5. **Given** un producto sin fotos, **When** intenta mostrarlo en la tienda, **Then** se le pide subir al menos una.

---

### User Story 5 - Gestionar las categorías (Priority: P3)

La administradora agrega, renombra, ordena y elimina categorías.

**Why this priority**: las cuatro categorías actuales alcanzan para empezar.

**Independent Test**: crear una categoría, asignarla a un producto y verla en la tienda.

**Acceptance Scenarios**:

1. **Given** las categorías actuales, **When** agrega «Llaveros», **Then** puede elegirla en el formulario de producto.
2. **Given** una categoría con productos, **When** la renombra, **Then** sus productos muestran el nombre nuevo.
3. **Given** una categoría con productos, **When** intenta eliminarla, **Then** no se elimina y ve cuántos productos debe mover antes.
4. **Given** una categoría sin productos, **When** la elimina y confirma, **Then** deja de aparecer.
5. **Given** una categoría «Imanes», **When** intenta crear «imanes», **Then** se rechaza por repetida.

---

### User Story 6 - Eliminar un producto (Priority: P3)

La administradora elimina un producto que ya no va a vender.

**Why this priority**: ocultar ya resuelve la necesidad inmediata.

**Independent Test**: eliminar un producto y comprobar que no está en el panel ni en la tienda.

**Acceptance Scenarios**:

1. **Given** un producto, **When** pulsa «Eliminar producto», **Then** se le pide confirmar y el mensaje nombra el producto, dice que no se puede deshacer y ofrece ocultarlo.
2. **Given** la confirmación, **When** cancela, **Then** nada cambia.
3. **Given** la confirmación, **When** acepta, **Then** el producto y sus fotos desaparecen del panel y de la tienda.

### Edge Cases

- La sesión vence mientras edita: al guardar, entra de nuevo y no pierde lo que escribió.
- Se corta la conexión al guardar o al subir una foto: ve que no se guardó y puede reintentar.
- Muestra un producto oculto que no tiene fotos: no se muestra, y ve por qué.
- Pulsa «Guardar» dos veces: se crea un solo producto.
- Dos dispositivos editan el mismo producto: al segundo se le avisa que cambió, antes de reemplazarlo.
- Dos productos con el mismo nombre: se permiten, y cada uno tiene su propia dirección.
- Un precio con puntos («18.000») vale lo mismo que «18000».
- Edita un producto que ya se eliminó en otro dispositivo: ve que no existe y vuelve a la lista.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: El sistema MUST permitir que la administradora active su cuenta eligiendo ella misma la contraseña, desde un enlace personal de un solo uso que vence a las 24 horas. El mismo tipo de enlace MUST servir para recuperar la cuenta.
- **FR-002**: El sistema MUST exigir contraseñas de 12 caracteres o más, y MUST NOT guardarlas ni mostrarlas en texto legible.
- **FR-003**: El sistema MUST permitir cambiar la contraseña y cerrar la sesión.
- **FR-004**: El sistema MUST impedir que alguien sin sesión vea o cambie datos del panel.
- **FR-005**: El sistema MUST limitar los intentos fallidos de ingreso.
- **FR-006**: La administradora MUST poder crear y editar productos con nombre, descripción, material, medidas, lugar, categoría, etiqueta, disponibilidad, precio y precio con descuento.
- **FR-007**: Nombre, categoría, lugar y precio MUST ser obligatorios. Los demás campos son opcionales.
- **FR-008**: Los precios MUST ser pesos colombianos enteros mayores que cero, y el descuento MUST ser menor que el precio.
- **FR-009**: La disponibilidad MUST ser una de tres: «En existencia», «Por encargo» o «Agotado».
- **FR-010**: La etiqueta MUST ser una de tres: «Pintado a mano», «Nuevo» o ninguna.
- **FR-011**: El lugar MUST ser Medellín, Guatapé o Comuna 13.
- **FR-012**: La tienda MUST mostrar los cambios guardados la próxima vez que alguien cargue la página.
- **FR-013**: La lista del panel MUST permitir buscar por nombre, filtrar por categoría y cambiar la visibilidad.
- **FR-014**: La administradora MUST poder subir, ordenar y quitar hasta 8 fotos por producto, en JPG, PNG o WebP, de hasta 10 MB cada una. Una foto HEIC MUST aceptarse cuando el dispositivo puede abrirla; si no puede, el mensaje MUST decir cómo guardarla en JPG.
- **FR-015**: Un producto sin fotos MUST NOT verse en la tienda.
- **FR-016**: La administradora MUST poder agregar, renombrar, ordenar y eliminar categorías, sin nombres repetidos ni productos sin categoría.
- **FR-017**: Eliminar un producto o una categoría MUST pedir confirmación.
- **FR-018**: El panel MUST funcionar en celular, tablet y escritorio, y solo con teclado.
- **FR-019**: Los 12 productos actuales MUST conservarse con sus precios y fotos.
- **FR-020**: La tienda MUST mostrar los productos agotados y por encargo, con su disponibilidad marcada.
- **FR-021**: El formulario MUST ofrecer una vista previa de la tarjeta con lo escrito, sin guardarlo.

### Key Entities

- **Administradora**: quien gestiona la tienda. Correo, contraseña protegida y si la cuenta está activa.
- **Producto**: lo que se vende. Los datos de FR-006, su visibilidad y su dirección en la tienda. Pertenece a una categoría.
- **Foto**: imagen de un producto, con su posición. La primera es la principal.
- **Categoría**: grupo de productos. Nombre único y posición.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: La administradora publica un producto nuevo con foto y precio en menos de 3 minutos desde el celular.
- **SC-002**: Cambia un precio en menos de 1 minuto, desde que abre la lista.
- **SC-003**: Todo cambio guardado se ve en la tienda en menos de 10 segundos al recargar.
- **SC-004**: Completa las tareas de las seis historias en la primera sesión sin ayuda técnica.
- **SC-005**: Ninguna pantalla del panel tiene desplazamiento horizontal a 375, 768 y 1440 px, ni fallas de accesibilidad en la revisión automática.

## Assumptions

- Hay una sola cuenta de administradora. No hay roles ni permisos.
- El catálogo tiene hasta 300 productos.
- La disponibilidad es un estado y no una cantidad: no se lleva inventario.
- Quien mantiene el proyecto le entrega el enlace a la administradora por un canal privado. La tienda no envía correos.
- La lista de lugares es fija en esta épica.
- El producto nuevo empieza oculto hasta que la administradora lo muestre.
- «Los más pedidos», «Pieza de la semana» y los textos de la portada van en la épica 3. WhatsApp, Instagram y correo de la tienda, y el detalle de producto, van en la épica 2.
- Las pantallas que el diseño no trae (activar la cuenta, cambiar contraseña, categorías) siguen el estilo de `admin-productos` y `admin-editar`.
- Subir fotos necesita que el almacenamiento de fotos esté activo en la cuenta de Cloudflare.
