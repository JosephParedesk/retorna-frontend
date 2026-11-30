export const VIEWS = {
  CATALOG: "catalogo",
  ORDERS: "pedidos",
  OPERATIONS: "operaciones",
};

// Solo el carrito vive en el navegador: es intencion de compra, no un pedido.
// Pedidos, solicitudes y reglas los guarda y decide el backend.
export const STORAGE_KEYS = {
  CART: "retorna_cart_v2", // v2: el carrito ahora guarda ids de variante, no indices
};

// Las ciudades con red de tiendas propia las valida el backend (R12/R27); aqui
// solo se listan para poblar el selector del formulario.
export const CITIES_WITH_STORE_PICKUP = ["Bogotá", "Medellín", "Cali", "Pasto", "Barranquilla"];
