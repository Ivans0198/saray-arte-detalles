# Contrato de rutas

| Ruta                | Leer                                                                 | Enviar                                                                                               |
| ------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/tienda/:slug`     | el producto, sus fotos y hasta 3 sugerencias; 404 si no está visible | no aplica                                                                                            |
| `/pedido`           | la pantalla; el pedido lo pone el navegador                          | no aplica                                                                                            |
| `/pedido/productos` | `?ids=1,2` → productos visibles de la lista; 400 si no son números   | no aplica                                                                                            |
| `/admin/contacto`   | los tres datos; sin sesión, 302 a ingresar                           | los tres datos → 200 con aviso; 400 con errores por campo; 503 si no llegó, y lo escrito se conserva |

Todas las pantallas de la tienda leen el contacto para el pie.

## `/pedido/productos`

```json
{
  "whatsapp": "573001234567",
  "products": [
    {
      "id": 3,
      "slug": "iman-chiva",
      "name": "Imán chiva «Toma pues pa’ vos»",
      "place": "Medellín",
      "photo": "/fotos/iman-chiva.jpg",
      "price": 12000,
      "discountPrice": null,
      "availability": "in_stock"
    }
  ]
}
```

`whatsapp` es nulo si no se ha configurado. Un producto oculto, eliminado o sin
foto no viene en la lista. No se guarda en caché. Admite hasta 300 ids, el tamaño del catálogo.

## Mensaje

```text
¡Hola, Saray Arte & Detalles! Quiero hacer este pedido:
• 2 × Imán chiva «Toma pues pa’ vos»
• 1 × Pocillo con plato «Un detallito de Medellín» (por encargo)
Total: $54.000
Nombre: Ana · Ciudad: Bogotá
Notas: Es para regalo
```

Sin notas, su línea no va. «Pedir ahora» usa el mismo mensaje con un producto y
sin nombre, ciudad ni notas.
