import { api as apiDemo } from "../demo/api.js";

// Vite redirige /api al backend en desarrollo (ver vite.config.js), asi que las
// rutas van relativas y no hay una URL de servidor repartida por el codigo.
const BASE = import.meta.env.VITE_API_URL ?? "";

async function request(path, options) {
  const response = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) {
    // El backend responde ProblemDetail; si algo falla antes, queda el status.
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.detail ?? `Error ${response.status} al llamar ${path}`);
  }
  return response.status === 204 ? null : response.json();
}

const apiReal = {
  catalogo: () => request("/api/catalogo"),
  pedidos: () => request("/api/pedidos"),
  crearPedido: (pedido) => request("/api/pedidos", { method: "POST", body: JSON.stringify(pedido) }),
  crearSolicitud: (solicitud) => request("/api/solicitudes", { method: "POST", body: JSON.stringify(solicitud) }),
  indicadores: () => request("/api/indicadores"),
  reglas: () => request("/api/reglas"),
  simular: (parametros) => request("/api/simulacion", { method: "POST", body: JSON.stringify(parametros) }),
};

// Con VITE_DEMO=1 (la versión publicada) todo corre en el navegador, sin backend.
export const api = import.meta.env.VITE_DEMO ? apiDemo : apiReal;
