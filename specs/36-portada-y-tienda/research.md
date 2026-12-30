# Research: Portada y recorrer la tienda

## Buscar y filtrar

- **Decision**: un formulario GET. El servidor lee los productos visibles, los filtra y ordena en memoria con funciones puras, y corta la página. Buscar compara sin tildes ni mayúsculas, con `textKey`, y exige todas las palabras.
- **Rationale**: SQLite no ignora tildes. Con 300 productos cabe en memoria, como ya hace el panel. Un formulario GET funciona sin JavaScript y deja todo en la dirección.
- **Alternatives considered**: una columna de búsqueda en D1 (otra copia que mantener); filtrar en el navegador (obliga a descargar todo el catálogo).
- **Con JavaScript**: una casilla, un lugar o un orden se aplica al cambiarlo. El texto se aplica con Enter o «Buscar». Cambiar un filtro vuelve a la página 1.
- **En el celular**: los filtros van en un `<details>`, que también abre sin JavaScript.

## Destacados

- **Decision**: dos columnas en `products`. Un índice único parcial permite una sola pieza de la semana. Marcar otra quita la anterior en la misma transacción y sube su versión.
- **Rationale**: al subir la versión, una pestaña vieja del producto anterior no puede volver a marcarlo sin ver el cambio.
- **El límite de cuatro**: se comprueba en la misma sentencia que guarda, para que dos pestañas no lo pasen. Un producto oculto conserva su lugar entre los cuatro.
- **Al empezar**: la migración marca los que trae el diseño, si existen en la base.

## Textos

- **Decision**: una sola fila, `store_texts`, que nace con los textos del diseño. Se muestran como texto con sus saltos de línea, nunca como HTML.
- **Alternatives considered**: tabla de clave y valor (pierde los límites por campo); editor con formato (más peso y más riesgo).

## Mensajes

- **Decision**: tabla `contact_messages`. El formulario es una acción de la portada. Un identificador por formulario hace que un doble envío llegue una vez.
- **Límite**: otro `ratelimit` de Cloudflare, cinco por minuto y por dirección IP, incluido en el plan gratis. La IP no se guarda.
- **Leído**: abrir la página de un mensaje envía «leído» desde el navegador. Leer una dirección nunca cambia datos, porque el navegador puede pedirla por adelantado.
- **El contador**: una ruta `admin-layout` sin pantalla lo lee, y `AdminShell` lo toma de ahí. React Router lo actualiza solo después de leer o eliminar.
- **Responder**: `wa.me` o `mailto:`, según lo que dejó la persona. Los datos se validan con las reglas del contacto de la tienda.

## Agregar desde la tarjeta

- **Decision**: un botón que suma una unidad con el almacén del pedido que ya existe. El aviso va en una sola región viva de la página, no en cada tarjeta.
- **La vista previa del panel** usa la misma tarjeta y no lleva el botón.

## Diferencias con el diseño

- «Explora por categoría» usa las categorías reales. La foto es la de su primer producto en el orden de la tienda.
- El botón flotante de WhatsApp no va: tapa contenido en el celular, y ya hay un botón en la bienvenida y otro en el contacto.
- «Comprar es así de fácil» solo sale si la tienda tiene WhatsApp, porque sus pasos dependen de él.
- El encabezado del celular lleva el menú del diseño.
- «Comuna 13» es un lugar, no una categoría: se filtra en la tienda.
