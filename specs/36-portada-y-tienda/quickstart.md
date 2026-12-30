# Quickstart: comprobar la portada y la tienda

```bash
npm ci
npm run dev
npm run admin:enlace -- prueba@example.test
```

1. **Buscar (US1):** en `/tienda` busca `guatape`, marca una categoría y ordena por menor precio. Abre un producto y vuelve: la lista sigue igual.
2. **Agregar (US2):** pulsa «Agregar» en una tarjeta. El encabezado suma uno.
3. **Portada (US3):** recorre `/`. Toca una categoría: la tienda abre filtrada. Desde `/pedido` pulsa «Nosotros».
4. **Destacados (US4):** en el panel, marca otra pieza de la semana. La portada cambia. Marca un quinto más pedido: se rechaza y nombra a los cuatro.
5. **Textos (US5):** en «Portada y textos» cambia el título y escribe los envíos. La portada cambia y el pie enlaza a `/envios-y-cambios`.
6. **Mensajes (US6):** envía un mensaje desde la portada. El menú del panel muestra 1. Ábrelo, respóndelo y elimínalo.

Las pruebas automáticas cubren lo mismo:

```bash
npm test
npm run e2e
```
