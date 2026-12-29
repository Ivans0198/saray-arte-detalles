# Data Model: Pedir por WhatsApp

`migrations/0003_contacto.sql` crea `store_contact`. Los productos no cambian.

## store_contact (D1)

| Campo       | Tipo         | Regla                                                     |
| ----------- | ------------ | --------------------------------------------------------- |
| `id`        | entero       | siempre 1: hay una sola fila                              |
| `whatsapp`  | texto o nulo | de 8 a 15 dígitos, con código de país y sin `+`           |
| `instagram` | texto o nulo | usuario de 1 a 30 letras, números, puntos o guiones bajos |
| `email`     | texto o nulo | correo de hasta 254 caracteres                            |

Nace con los tres datos en nulo.

**Lo que se acepta al escribir**

- WhatsApp: con espacios, guiones, paréntesis o `+`. `300 123 4567`, `57 300 123 4567` y `+57 300 123 4567` guardan `573001234567`.
- Instagram: `usuario`, `@usuario` o `https://www.instagram.com/usuario/` guardan `usuario`.

## Pedido (navegador)

Clave `saray.pedido.v1` en `localStorage`: una lista de líneas en el orden en
que se agregaron.

| Campo      | Tipo   | Regla                                         |
| ---------- | ------ | --------------------------------------------- |
| `id`       | entero | el producto; no se repite en la lista         |
| `name`     | texto  | el nombre que vio el cliente                  |
| `quantity` | entero | de 1 a 99                                     |
| `price`    | entero | el último precio que vio, ya con su descuento |

**Al abrir «Mi pedido»** cada línea se cruza con el producto de hoy:

| Producto de hoy                | Estado        | ¿Suma y va en el mensaje? |
| ------------------------------ | ------------- | ------------------------- |
| visible, mismo precio          | al día        | sí                        |
| visible, otro precio           | precio nuevo  | sí, con el precio nuevo   |
| `made_to_order`                | por encargo   | sí, marcado               |
| `sold_out`, oculto o eliminado | no disponible | no                        |

El encabezado cuenta las unidades guardadas. El total y «Productos (n)» cuentan
solo las disponibles.

## Datos del cliente (navegador)

| Campo  | Regla                            |
| ------ | -------------------------------- |
| Nombre | obligatorio, hasta 80 caracteres |
| Ciudad | obligatoria, hasta 80 caracteres |
| Notas  | opcionales, hasta 300 caracteres |

Viven solo mientras la página está abierta. Nunca se envían a la tienda.
