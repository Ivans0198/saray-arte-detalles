import {
  type RouteConfig,
  index,
  layout,
  prefix,
  route,
} from "@react-router/dev/routes";

export default [
  layout("routes/store-layout.tsx", [
    index("routes/home.tsx"),
    route("tienda", "routes/store.tsx"),
    route("tienda/:slug", "routes/product.tsx"),
    route("pedido", "routes/order.tsx"),
    route("envios-y-cambios", "routes/shipping.tsx"),
  ]),
  route("pedido/productos", "routes/order-products.ts"),
  route("media/:key", "routes/media.ts"),
  ...prefix("admin", [
    layout("routes/admin-layout.tsx", [
      index("routes/admin-products.tsx"),
      route("productos/nuevo", "routes/admin-product-new.tsx"),
      route("productos/:id", "routes/admin-product-edit.tsx"),
      route("categorias", "routes/admin-categories.tsx"),
      route("textos", "routes/admin-texts.tsx"),
      route("mensajes", "routes/admin-messages.tsx"),
      route("mensajes/:id", "routes/admin-message.tsx"),
      route("contacto", "routes/admin-contact.tsx"),
      route("cuenta", "routes/admin-account.tsx"),
    ]),
    route("ingresar", "routes/admin-login.tsx"),
    route("activar/:token", "routes/admin-activate.tsx"),
    route("salir", "routes/admin-logout.ts"),
  ]),
] satisfies RouteConfig;
