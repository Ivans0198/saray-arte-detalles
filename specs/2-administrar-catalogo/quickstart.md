# Quickstart: comprobar la gestión del catálogo

```bash
npm ci
npm run dev
npm run admin:enlace -- prueba@example.test
```

1. **Cuenta (US1):** abre el enlace, elige una contraseña de 12 caracteres y entra. Vuelve a abrirlo: ya no sirve.
2. **Producto (US2):** crea «Llavero de prueba» a 10.000. Ponle un descuento de 10.000: se rechaza. Ponle 8.000: se guarda.
3. **Visibilidad (US3):** busca «iman guatape» sin tildes. Oculta el que sale y comprueba que ya no está en `/tienda`.
4. **Fotos (US4):** súbele dos fotos al llavero, cambia la principal y muéstralo. En `/tienda` se ve con la foto correcta y $10.000 tachado junto a $8.000.
5. **Categorías (US5):** crea «Llaveros» y muévelo ahí. Intenta eliminar «Imanes»: dice cuántos productos tiene.
6. **Eliminar (US6):** elimina el llavero. Ya no está en el panel ni en la tienda.

Las pruebas automáticas cubren lo mismo:

```bash
npm test
npm run e2e
```

Los datos y las reglas están en [data-model.md](./data-model.md); las
respuestas de cada ruta, en [contracts/rutas.md](./contracts/rutas.md).
