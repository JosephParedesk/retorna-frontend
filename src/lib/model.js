// Configuración de presentación del panel operativo. El modelo dinámico y el
// motor de reglas viven en el backend (co.retorna.cambios.domain); aquí solo queda
// cómo se etiqueta y se dibuja lo que devuelve la API.

export const DEFAULT_PARAMS = {
  ventasDiarias: 1000,
  tasaSolicitud: 0.08, // τ
  tasaElegibilidad: 0.85, // e
  diasDesfase: 5, // L
  proporcionReintegro: 0.9, // ρ
  valorPrenda: 85000, // v
  margenGanancia: 0.35, // m
};

export const PARAM_CONTROLS = [
  { key: "ventasDiarias", label: "Ventas diarias", min: 200, max: 3000, step: 50, format: (v) => v.toLocaleString("es-CO") + " u/día" },
  { key: "tasaSolicitud", label: "Tasa de solicitud", min: 0.02, max: 0.3, step: 0.01, format: (v) => (v * 100).toFixed(0) + "%" },
  { key: "tasaElegibilidad", label: "Tasa de aprobación", min: 0.3, max: 1, step: 0.01, format: (v) => (v * 100).toFixed(0) + "%" },
  { key: "diasDesfase", label: "Días entre entrega y solicitud", min: 1, max: 15, step: 1, format: (v) => v + " días" },
  { key: "proporcionReintegro", label: "Proporción de reintegro", min: 0.3, max: 1, step: 0.01, format: (v) => (v * 100).toFixed(0) + "%" },
  { key: "margenGanancia", label: "Margen de ganancia", min: 0.05, max: 0.8, step: 0.01, format: (v) => (v * 100).toFixed(0) + "%" },
];

// Las claves son las del JSON de /api/simulacion.
export const INVENTORY_SERIES = [
  { key: "inventarioVendible", label: "Inventario vendible", color: "var(--s1)" },
  { key: "enPoderDelCliente", label: "En poder del cliente", color: "var(--s2)" },
  { key: "enTransitoInverso", label: "En tránsito de regreso", color: "var(--s3)" },
  { key: "enInspeccion", label: "En inspección", color: "var(--s4)" },
  { key: "merma", label: "Dado de baja (merma)", color: "var(--s5)" },
];
