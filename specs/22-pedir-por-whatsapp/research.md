# Research: Pedir por WhatsApp

## Dónde vive el pedido

- **Decision**: en `localStorage`, clave `saray.pedido.v1`. Cada línea guarda el id, el nombre, la cantidad y el último precio visto. Un módulo con `useSyncExternalStore` lo comparte entre componentes, y el evento `storage`, entre pestañas.
- **Rationale**: no hay cuentas y la spec prohíbe guardar datos del cliente (FR-018). El nombre permite decir cuál producto ya no existe.
- **Alternatives considered**: cookie (viaja en cada solicitud y cabe poco); tabla en D1 (guarda datos que la spec prohíbe).
- **Si el navegador no deja guardar**: queda en memoria mientras la página está abierta. Un contenido que no se entiende se descarta.

## Precios y disponibilidad vigentes

- **Decision**: `GET /pedido/productos?ids=` responde los productos visibles de esa lista. Se pide al abrir «Mi pedido» y otra vez al enviar. El que falta en la respuesta ya no está disponible.
- **Rationale**: el precio guardado nunca se usa para cobrar; solo para avisar que cambió. La dirección lleva ids, nada del cliente.

## Abrir WhatsApp

- **Decision**: `https://wa.me/<número>?text=<mensaje>`, en la misma pestaña.
- **Rationale**: antes hay que comprobar los precios, y Safari bloquea una ventana nueva que se abre después de esperar una respuesta. `wa.me` abre la aplicación o WhatsApp Web.
- **Alternatives considered**: ventana nueva (bloqueada en iPhone); API de WhatsApp Business (de pago y con registro).
- **Copiar el mensaje**: un botón, para quien no puede abrir WhatsApp en ese dispositivo.

## Contacto

- **Decision**: tabla `store_contact` con una sola fila. Un dato vacío es nulo. El WhatsApp se guarda solo con dígitos y código de país; el Instagram, solo el usuario.
- **Rationale**: un dato con forma única evita enlaces rotos. Son tres datos conocidos: una tabla de clave y valor no aporta.
- **Celular sin código**: 10 dígitos que empiezan por 3 llevan 57 delante. Otro número necesita el `+` y su código.

## Textos que dependen del contacto

- **Decision**: «Pide fácil por WhatsApp», en la franja de arriba, solo sale si hay WhatsApp.
- **Rationale**: sin número, esa frase no es cierta (FR-016).

## Rutas en el navegador

- **Decision**: se mantiene el descubrimiento de rutas por partes.
- **Rationale**: cargarlas todas al principio evitaría un error raro cuando la conexión se corta justo al abrir una página, pero le entregaría a cada cliente la lista de direcciones del panel (FR-020).

## Pruebas que cambian el contacto

- **Decision**: la base de los e2e trae un contacto ficticio. Los tests que lo cambian o lo borran van todos en `tests/contact.spec.ts`, en serie y con `@cambia`, y lo dejan como estaba.
- **Rationale**: el contacto es uno solo y lo ven todas las pantallas de la tienda.
