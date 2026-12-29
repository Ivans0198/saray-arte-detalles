# Feature Specification: Pedir por WhatsApp

**Feature Branch**: `spec-22`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "El cliente ve el detalle de cada producto, arma su pedido en un carrito con cantidades y lo envía por WhatsApp con el total, sin pasarela de pago. El WhatsApp, el Instagram y el correo son marcadores que la administradora cambia desde el panel."

## Clarifications

### Session 2026-12-29

Respondidas por el agente por delegación de la persona, que las confirma o las
cambia antes de unir este pull request.

- Q: ¿El cliente necesita una cuenta para pedir? → A: No. Solo escribe su nombre y su ciudad.
- Q: ¿La tienda guarda los pedidos o los datos del cliente? → A: No. El pedido vive en el dispositivo del cliente y llega por WhatsApp; el panel no tiene lista de pedidos.
- Q: ¿Se puede pedir un producto agotado o por encargo? → A: El agotado no. El que es por encargo sí, y el mensaje lo dice.
- Q: ¿Qué pasa si todavía no hay un número de WhatsApp? → A: El cliente puede armar su pedido, pero no enviarlo, y ve por qué. La tienda nunca abre un chat con un número de ejemplo.
- Q: ¿El pedido se vacía al abrir WhatsApp? → A: No. La tienda no sabe si el mensaje se envió, así que lo conserva y ofrece vaciarlo.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Configurar los datos de contacto (Priority: P1)

La administradora escribe o cambia el WhatsApp, el Instagram y el correo de la
tienda desde el panel, sin ayuda técnica.

**Why this priority**: sin un número propio, ningún pedido puede llegar.

**Independent Test**: guardar los tres datos, verlos en la tienda, cambiarlos y ver el cambio.

**Acceptance Scenarios**:

1. **Given** una sesión de administradora, **When** guarda un WhatsApp, un Instagram y un correo válidos, **Then** el pie de la tienda enlaza a los tres.
2. **Given** los datos guardados, **When** cambia el WhatsApp, **Then** los pedidos siguientes van al número nuevo.
3. **Given** el formulario, **When** escribe un número o un correo que no es válido, **Then** no se guarda, el campo dice qué corregir y lo demás que escribió sigue ahí.
4. **Given** un dato vacío, **When** alguien mira la tienda, **Then** ese dato no aparece.
5. **Given** una persona sin sesión, **When** abre la pantalla de contacto del panel, **Then** llega a la pantalla de ingreso.
6. **Given** que falta el WhatsApp, **When** la administradora entra al panel, **Then** ve un aviso de que la tienda no puede recibir pedidos y cómo resolverlo.

---

### User Story 2 - Ver el detalle de un producto (Priority: P1)

El cliente abre un producto desde la tienda y ve sus fotos, su precio, su
descripción y si está disponible.

**Why this priority**: es donde el cliente decide comprar.

**Independent Test**: abrir un producto con varias fotos y descuento, y comprobar cada dato.

**Acceptance Scenarios**:

1. **Given** la tienda, **When** el cliente toca un producto, **Then** ve su detalle en una dirección propia, que puede compartir.
2. **Given** un producto con varias fotos, **When** elige una miniatura, **Then** esa foto se ve en grande.
3. **Given** un producto con descuento, **When** abre el detalle, **Then** ve el precio anterior tachado y el nuevo al lado.
4. **Given** un producto sin material, medidas o descripción, **When** abre el detalle, **Then** ese dato no aparece.
5. **Given** un producto oculto o eliminado, **When** alguien abre su dirección, **Then** ve que ya no está y cómo volver a la tienda.
6. **Given** el detalle, **When** hay más productos visibles, **Then** ve hasta tres sugerencias, primero las de su misma categoría.

---

### User Story 3 - Armar el pedido (Priority: P1)

El cliente agrega productos con su cantidad, los revisa en «Mi pedido», cambia
cantidades y quita lo que no quiere.

**Why this priority**: es lo que permite pedir varios productos de una vez.

**Independent Test**: agregar dos productos, cambiar una cantidad, quitar uno y comprobar el total.

**Acceptance Scenarios**:

1. **Given** el detalle de un producto disponible, **When** elige 2 y pulsa «Agregar al pedido», **Then** ve que se agregó y el encabezado muestra «Mi pedido (2)».
2. **Given** un producto que ya está en el pedido, **When** lo agrega otra vez, **Then** se suman las cantidades y no se repite la línea.
3. **Given** «Mi pedido», **When** cambia una cantidad o quita un producto, **Then** cambian el valor de la línea, el número de productos y el total.
4. **Given** un pedido armado, **When** cierra el navegador y vuelve en el mismo dispositivo, **Then** el pedido sigue ahí.
5. **Given** un producto agotado, **When** abre su detalle, **Then** no puede agregarlo y ve que está agotado.
6. **Given** un pedido vacío, **When** abre «Mi pedido», **Then** ve que no hay productos y cómo ir a la tienda.
7. **Given** un producto del pedido cuyo precio cambió, **When** abre «Mi pedido», **Then** ve el precio actual y un aviso del cambio.
8. **Given** un producto del pedido que se agotó, se ocultó o se eliminó, **When** abre «Mi pedido», **Then** ve que no está disponible, no suma en el total y puede quitarlo.

---

### User Story 4 - Enviar el pedido por WhatsApp (Priority: P1)

El cliente escribe su nombre y su ciudad, y abre WhatsApp con el pedido ya
redactado para la tienda. Allí acuerdan el pago y el envío.

**Why this priority**: es el cierre de la venta.

**Independent Test**: con dos productos en el pedido, enviarlo y comprobar el número y el texto del mensaje.

**Acceptance Scenarios**:

1. **Given** un pedido con nombre y ciudad, **When** pulsa «Enviar pedido por WhatsApp», **Then** se abre WhatsApp con el número de la tienda y un mensaje con cada producto, su cantidad, el total, el nombre, la ciudad y las notas.
2. **Given** «Mi pedido», **When** cambia un dato o una cantidad, **Then** la muestra «Así llega tu mensaje» cambia igual.
3. **Given** el nombre o la ciudad vacíos, **When** intenta enviar, **Then** no se abre WhatsApp y el campo dice qué falta.
4. **Given** un producto por encargo en el pedido, **When** lo envía, **Then** el mensaje lo marca como «por encargo».
5. **Given** que abrió WhatsApp, **When** vuelve a la tienda, **Then** el pedido sigue ahí y puede vaciarlo.
6. **Given** el detalle de un producto, **When** pulsa «Pedir ahora por WhatsApp», **Then** se abre WhatsApp con ese producto, la cantidad elegida y el total, y «Mi pedido» no cambia.
7. **Given** que la tienda no tiene WhatsApp, **When** intenta enviar, **Then** no puede y ve que por ahora no se reciben pedidos.
8. **Given** que un precio o una disponibilidad cambió con «Mi pedido» abierto, **When** intenta enviar, **Then** ve el cambio y el total nuevo antes de que se abra WhatsApp.

### Edge Cases

- El navegador no deja guardar datos: el pedido funciona mientras la página está abierta.
- Hay dos pestañas abiertas: las dos muestran el mismo pedido.
- El pedido guardado está dañado o es de otra versión: empieza vacío, sin error.
- Una cantidad vacía, cero, negativa o mayor que 99: queda entre 1 y 99.
- Un nombre o unas notas con emojis, saltos de línea o signos: llegan iguales en el mensaje.
- El dispositivo no tiene WhatsApp instalado: se abre WhatsApp Web, y el mensaje también se puede copiar.
- Se corta la conexión al enviar: ve que no se pudo comprobar el pedido y puede reintentar. No pierde nada.
- La administradora escribe el WhatsApp con espacios, guiones o el +57: vale igual.
- La administradora escribe el Instagram con @, sin ella o como enlace: vale igual.
- Un producto cambia de nombre: su dirección anterior sigue abriendo.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: La administradora MUST poder guardar, cambiar y borrar el WhatsApp, el Instagram y el correo de la tienda desde el panel, y nadie sin sesión MUST poder hacerlo.
- **FR-002**: El sistema MUST validar los tres datos y guardar el WhatsApp con su código de país. Un celular colombiano de 10 dígitos MUST aceptarse sin código.
- **FR-003**: La tienda MUST mostrar en el pie solo los datos de contacto que existen.
- **FR-004**: El panel MUST avisar cuando falta el WhatsApp.
- **FR-005**: Cada producto visible MUST tener una página propia con sus fotos, nombre, etiqueta, precio, descuento, descripción, material, medidas, lugar y disponibilidad. Un dato vacío MUST NOT mostrarse.
- **FR-006**: Un producto oculto o eliminado MUST NOT mostrar sus datos.
- **FR-007**: El detalle MUST sugerir hasta tres productos visibles distintos, primero los de la misma categoría.
- **FR-008**: El cliente MUST poder agregar productos, cambiar su cantidad entre 1 y 99 y quitarlos, sin crear una cuenta.
- **FR-009**: El encabezado de la tienda MUST mostrar cuántas unidades hay en el pedido.
- **FR-010**: El pedido MUST conservarse en el dispositivo del cliente entre visitas.
- **FR-011**: El valor de cada línea y el total MUST usar el precio vigente, con su descuento.
- **FR-012**: Un producto agotado, oculto o eliminado MUST NOT poder agregarse, sumar en el total ni ir en el mensaje.
- **FR-013**: El cliente MUST escribir su nombre y su ciudad para enviar «Mi pedido». Las notas son opcionales y admiten hasta 300 caracteres.
- **FR-014**: El sistema MUST comprobar precios y disponibilidad antes de abrir WhatsApp, y MUST mostrar cualquier cambio primero.
- **FR-015**: El mensaje MUST llevar cada producto con su cantidad, el total, el nombre, la ciudad y las notas, y MUST verse antes de enviarlo.
- **FR-016**: Sin un WhatsApp configurado, la tienda MUST NOT abrir ningún chat y MUST decir que por ahora no recibe pedidos.
- **FR-017**: El cliente MUST poder pedir un solo producto desde su detalle, sin cambiar su pedido.
- **FR-018**: El sistema MUST NOT guardar en la tienda el nombre, la ciudad, las notas ni el pedido del cliente.
- **FR-019**: Las pantallas MUST funcionar en celular, tablet y escritorio, y solo con teclado.
- **FR-020**: La tienda MUST NOT prometer pagos en línea ni mostrar enlaces al panel.

### Key Entities

- **Contacto de la tienda**: WhatsApp, Instagram y correo. Cada uno puede faltar.
- **Pedido**: lista de productos con su cantidad, en el dispositivo del cliente. No se guarda en la tienda.
- **Línea del pedido**: un producto, su cantidad y el último precio que vio el cliente, para avisarle si cambió.
- **Mensaje**: el texto que se envía, hecho con el pedido y los datos del cliente.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Un cliente pasa de la tienda al mensaje listo en WhatsApp en menos de 2 minutos, con dos productos, desde el celular.
- **SC-002**: En todos los pedidos, el total del mensaje es igual al que el cliente vio en pantalla y al de los precios vigentes.
- **SC-003**: La administradora cambia el número de WhatsApp en menos de 1 minuto, y el siguiente pedido va al número nuevo.
- **SC-004**: Ningún pedido sale hacia un número que la administradora no guardó.
- **SC-005**: Ninguna pantalla nueva tiene desplazamiento horizontal a 375, 768 y 1440 px, ni fallas de accesibilidad en la revisión automática.

## Assumptions

- La tienda vende en pesos colombianos y el envío se acuerda por chat: no se calcula.
- La tienda no envía el mensaje: lo envía el cliente desde su WhatsApp.
- La administradora lleva sus pedidos en WhatsApp. Una lista de pedidos en el panel sería otra épica.
- El diseño dice «Pronto podrás pagar en línea». No se incluye, porque hoy no es cierto.
- La cuarta miniatura del diseño, «Por detrás», es un ejemplo: solo se muestran las fotos que existen.
- El formulario de contacto y sus mensajes, y la portada completa, van en la épica 3.
- La pantalla de contacto del panel no tiene diseño: sigue el estilo de las demás.
