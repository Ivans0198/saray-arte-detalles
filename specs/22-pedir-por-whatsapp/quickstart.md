# Quickstart: comprobar los pedidos por WhatsApp

```bash
npm ci
npm run dev
npm run admin:enlace -- prueba@example.test
```

1. **Sin contacto:** abre `/tienda`. El pie no muestra enlaces. En `/admin` hay un aviso de que falta el WhatsApp.
2. **Contacto (US1):** en **Contacto** escribe `300 123`: se rechaza. Escribe `300 123 4567`, `@prueba` y un correo. El pie de la tienda enlaza a los tres.
3. **Detalle (US2):** abre un producto desde la tienda. Cambia la foto grande con las miniaturas y mira las sugerencias.
4. **Pedido (US3):** agrega 2 de ese y 1 de otro. El encabezado dice «Mi pedido (3)». Cierra la pestaña y vuelve: sigue ahí.
5. **Cambio de precio (US3):** desde el panel, cambia el precio de uno y marca el otro como agotado. En «Mi pedido» se ven los dos avisos y el total solo suma el disponible.
6. **Envío (US4):** intenta enviar sin nombre: se pide. Escríbelo con la ciudad y envía. WhatsApp abre con el número y el mismo mensaje de la muestra.

Las pruebas automáticas cubren lo mismo, sin salir a WhatsApp:

```bash
npm test
npm run e2e
```

Los datos y las reglas están en [data-model.md](./data-model.md); las rutas y
el mensaje, en [contracts/rutas.md](./contracts/rutas.md).
