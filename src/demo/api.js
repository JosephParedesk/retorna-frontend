// Backend de demostración para publicar el frontend sin servidor (VITE_DEMO=1).
// Es una traducción directa de co.retorna.cambios.domain: mismas reglas, mismo orden,
// mismos textos y el mismo modelo dinámico. Los pedidos se guardan en localStorage.
import catalogo from "./catalogo.json";

const CLAVE = "retorna-demo";
const leer = () => JSON.parse(localStorage.getItem(CLAVE) ?? '{"pedidos":[],"solicitudes":[]}');
const guardar = (db) => localStorage.setItem(CLAVE, JSON.stringify(db));
const hoy = () => new Date().toLocaleDateString("en-CA"); // fecha local AAAA-MM-DD, como LocalDate.now()
const dias = (desde, hasta) => Math.round((new Date(hasta) - new Date(desde)) / 86_400_000);
const id = () => crypto.randomUUID();

// PoliticaCambios
const COSTO_RECOGIDA = 7_000, COSTO_DESPACHO = 7_000, COSTO_INSPECCION = 1_500, COSTO_REACOND = 1_000;
const COSTO_TOTAL_CAMBIO = COSTO_RECOGIDA + COSTO_DESPACHO + COSTO_INSPECCION + COSTO_REACOND;
const CIUDADES_CON_TIENDA = ["bogota", "medellin", "cali", "pasto", "barranquilla"];
const sinTildes = (t) => t.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const COSTO_MODALIDAD = { domicilio: 7_000, recogida_tienda: 5_000 };
// La demo no tiene campaña de prendas ni día sin IVA vigentes, igual que los datos maestros (V3).
const CAMPANA_VIGENTE = false, DIA_SIN_IVA = false;

const esGarantia = (motivo) => motivo === "garantia" || motivo === "defecto";

function ventanaAplicable(c) {
  if (c.campanaVigente && c.tipo === "prenda") return 60;
  return 30;
}

const REGLAS = [
  { id: "R09", descripcion: "Las prendas personalizadas no admiten cambio ni devolucion",
    aplica: (c) => (c.personalizada ? "la prenda es personalizada" : null) },
  { id: "R08", descripcion: "Articulo promocional u obsequio: solo procede por garantia",
    aplica: (c) => (c.promocional && !esGarantia(c.motivo) ? "articulo promocional u obsequio sin motivo de garantia" : null) },
  { id: "R01", descripcion: "Ventana de cambio: 30 dias general, 60 para prendas en campana, 30 para calzado",
    aplica: (c) => {
      if (esGarantia(c.motivo)) return null;
      const ventana = ventanaAplicable(c);
      if (c.diasDesdeEntrega <= ventana) return null;
      if (c.campanaVigente && c.tipo === "calzado") return `el calzado queda excluido de la campana de prendas despues de ${ventana} dias`;
      return `fuera de la ventana permitida (${c.diasDesdeEntrega} dias > ${ventana})`;
    } },
  { id: "R04", descripcion: "La prenda debe estar sin uso",
    aplica: (c) => (c.sinUso ? null : "la prenda no esta en estado sin uso") },
  { id: "R05", descripcion: "La prenda debe conservar la etiqueta original",
    aplica: (c) => (c.etiquetaOriginal ? null : "no conserva la etiqueta original") },
  { id: "R06", descripcion: "Debe presentarse factura o certificado de cambio",
    aplica: (c) => (c.soporte !== "ninguno" ? null : "no cuenta con factura ni certificado de cambio") },
  { id: "R11", descripcion: "Compra en dia sin IVA: solo cambio por la misma referencia y el mismo valor",
    aplica: (c) => (!c.diaSinIva || (c.mismaReferencia && c.mismoValor) ? null : "compra de dia sin IVA: solo se admite cambio por la misma referencia y valor") },
];

// Cada condición recibe la aprobación acumulada y devuelve [cambios, nota].
const CONDICIONES = [
  { id: "R12", descripcion: "Recogida en tienda en 24 h solo en ciudades con red propia",
    aplicar: (c) => (CIUDADES_CON_TIENDA.includes(sinTildes(c.ciudad))
      ? [{}, "ciudad con cobertura: recogida en tienda disponible en 24 h"]
      : [{ modalidad: "domicilio" }, "ciudad sin cobertura: solo disponible envio a domicilio"]) },
  { id: "R07", descripcion: "Primer cambio sin costo de envio; reincidente paga la tarifa de su modalidad",
    aplicar: (c, a) => {
      if (c.cambiosPrevios === 0) return [{ costoEnvio: 0 }, "primer cambio del item: envio sin costo"];
      const costo = COSTO_MODALIDAD[a.modalidad];
      return [{ costoEnvio: costo }, `cambio reincidente (${c.cambiosPrevios} previo(s)): envio estandar por ${a.modalidad} de $${costo}`];
    } },
  { id: "R26", descripcion: "Sin stock en la talla destino se ofrece nota credito u otra referencia",
    aplicar: (c) => {
      if (!c.varianteDestino) return [{}, "devolucion sin talla destino: no aplica verificacion de stock"];
      return c.varianteDestino.stock > 0
        ? [{}, `talla ${c.varianteDestino.talla} con stock disponible: cambio confirmado`]
        : [{}, `sin stock en la talla ${c.varianteDestino.talla}: se ofrece nota credito o cambio a otra referencia`];
    } },
  { id: "R23", descripcion: "Diferencia de valor: nota credito a favor o cobro antes del despacho",
    aplicar: (c) => {
      const d = c.valorDestino - c.valorOrigen;
      if (d === 0) return [{}, "mismo valor: cambio sin diferencia de pago"];
      return d < 0
        ? [{}, `saldo a favor del cliente: nota credito por $${-d}`]
        : [{}, `diferencia a cargo del cliente: $${d} antes del despacho`];
    } },
  { id: "R10", descripcion: "Compra presencial: reintegro en especie, sin devolucion de dinero",
    aplicar: (c) => [{}, c.canalCompra.toLowerCase() === "tienda"
      ? "compra presencial: el reintegro se hace en especie"
      : "compra en linea: aplica devolucion de dinero o cambio"] },
  { id: "C(u)", descripcion: "Costo interno del cambio: recogida, despacho, inspeccion y reacondicionamiento",
    aplicar: () => [{}, `costo logistico interno estimado: $${COSTO_TOTAL_CAMBIO}`] },
];

function evaluar(c) {
  const traza = [];
  for (const r of REGLAS) {
    const motivo = r.aplica(c);
    if (motivo) {
      traza.push({ reglaId: r.id, descripcion: r.descripcion, cumple: false, nota: motivo });
      return { aprobada: false, reglaRechazo: r.id, motivoRechazo: motivo, modalidad: c.modalidad, costoEnvio: 0, notas: [], evaluaciones: traza };
    }
    traza.push({ reglaId: r.id, descripcion: r.descripcion, cumple: true, nota: null });
  }
  let a = { modalidad: c.modalidad, costoEnvio: 0 };
  const notas = [];
  for (const k of CONDICIONES) {
    const [cambios, nota] = k.aplicar(c, a);
    a = { ...a, ...cambios };
    notas.push(nota);
    traza.push({ reglaId: k.id, descripcion: k.descripcion, cumple: true, nota });
  }
  return { aprobada: true, reglaRechazo: null, motivoRechazo: null, ...a, notas, evaluaciones: traza };
}

const variantes = new Map(catalogo.flatMap((p) => p.variantes.map((v) => [v.id, { producto: p, variante: v }])));

function crearPedido({ fecha, canal, items }) {
  const db = leer();
  const lineas = items.map(({ varianteId, cantidad }) => {
    const hallada = variantes.get(varianteId);
    if (!hallada) throw new Error("no existe la variante " + varianteId);
    const { producto, variante } = hallada;
    return { id: id(), producto, varianteId, talla: variante.talla, color: variante.color, cantidad, precio: producto.precio };
  });
  const pedido = { id: id(), fecha: fecha || hoy(), canal: canal || "web", total: lineas.reduce((s, l) => s + l.precio * l.cantidad, 0), items: lineas };
  db.pedidos.unshift(pedido);
  guardar(db);
  return pedido;
}

function pedidos() {
  const db = leer();
  return db.pedidos.map((p) => ({
    ...p,
    items: p.items.map((item) => {
      const solicitudes = db.solicitudes.filter((s) => s.itemPedidoId === item.id);
      return { ...item, cambiosPrevios: solicitudes.filter((s) => s.aprobada).length, solicitudes };
    }),
  }));
}

function crearSolicitud(r) {
  const db = leer();
  const pedido = db.pedidos.find((p) => p.items.some((i) => i.id === r.itemPedidoId));
  if (!pedido) throw new Error("no existe el item " + r.itemPedidoId);
  const item = pedido.items.find((i) => i.id === r.itemPedidoId);
  const destino = r.varianteDestinoId ? variantes.get(r.varianteDestinoId) : null;
  if (r.varianteDestinoId && !destino) throw new Error("no existe la variante " + r.varianteDestinoId);
  const mismaReferencia = !destino || destino.producto.id === item.producto.id;
  const valorDestino = mismaReferencia ? item.precio : destino.producto.precio;
  const contexto = {
    tipo: item.producto.tipo, promocional: item.producto.promocional, personalizada: false,
    cambiosPrevios: db.solicitudes.filter((s) => s.itemPedidoId === item.id && s.aprobada).length,
    motivo: r.motivo.toLowerCase(), modalidad: r.modalidad.toLowerCase(), soporte: r.soporte.toLowerCase(),
    sinUso: r.sinUso, etiquetaOriginal: r.etiquetaOriginal, ciudad: r.ciudad, canalCompra: pedido.canal,
    diasDesdeEntrega: dias(pedido.fecha, hoy()), campanaVigente: CAMPANA_VIGENTE, diaSinIva: DIA_SIN_IVA,
    varianteDestino: destino?.variante ?? null, mismaReferencia,
    valorOrigen: item.precio, valorDestino, mismoValor: valorDestino === item.precio,
  };
  const v = evaluar(contexto);
  const solicitud = {
    id: id(), itemPedidoId: item.id, fecha: hoy(), motivo: contexto.motivo,
    estado: v.aprobada ? "aprobada" : "rechazada", modalidad: v.modalidad, ciudad: r.ciudad,
    diasDesdeEntrega: contexto.diasDesdeEntrega, aprobada: v.aprobada, reglaRechazo: v.reglaRechazo,
    motivoRechazo: v.motivoRechazo, costoEnvio: v.costoEnvio, resultadoInspeccion: null,
    notas: v.notas, evaluaciones: v.evaluaciones,
  };
  db.solicitudes.push(solicitud);
  guardar(db);
  return solicitud;
}

// JdbcIndicadoresRepository: en la demo no hay inspecciones, así que recibidas y merma quedan en cero.
function indicadores() {
  const db = leer();
  const vendidas = db.pedidos.flatMap((p) => p.items).reduce((s, i) => s + i.cantidad, 0);
  const solicitudes = db.solicitudes.length;
  const aprobadas = db.solicitudes.filter((s) => s.aprobada).length;
  const pct = (parte, total) => (total === 0 ? 0 : (parte * 100) / total);
  const costoAcumulado = COSTO_TOTAL_CAMBIO * aprobadas;
  return {
    unidadesVendidas: vendidas, solicitudes, solicitudesAprobadas: aprobadas,
    unidadesRecibidas: 0, unidadesVendibles: 0, unidadesMerma: 0,
    tasaCambio: pct(solicitudes, vendidas), tasaElegibilidad: pct(aprobadas, solicitudes),
    tasaReintegro: 0, tasaMerma: 0, costoUnitarioCambio: COSTO_TOTAL_CAMBIO,
    costoPorCambio: aprobadas === 0 ? 0 : Math.round(costoAcumulado / aprobadas),
    costoAcumulado, duracionCicloDias: null,
  };
}

const reglas = () => [
  ...REGLAS.map((r) => ({ id: r.id, descripcion: r.descripcion, tipo: "elegibilidad" })),
  ...CONDICIONES.map((c) => ({ id: c.id, descripcion: c.descripcion, tipo: "condicion de aprobacion" })),
];

// ModeloDinamico.proyectar + resumir
function simular(p) {
  const n = p.dias ?? 30, TRANSITO = 2;
  const vendible = [5 * p.ventasDiarias], cliente = [0], transito = [0], inspeccion = [0], merma = [0], aprobadas = [0], ventas = [p.ventasDiarias];
  const nn = (x) => Math.max(0, x);
  for (let t = 0; t < n; t++) {
    const hoyV = p.ventasDiarias;
    const desfase = t - p.diasDesfase >= 0 ? ventas[t - p.diasDesfase] : 0;
    const aprob = p.tasaElegibilidad * p.tasaSolicitud * desfase;
    const vencen = desfase * (1 - p.tasaSolicitud);
    const recibidas = t - TRANSITO >= 0 ? aprobadas[t - TRANSITO] : 0;
    vendible.push(nn(vendible[t] - hoyV + p.proporcionReintegro * inspeccion[t] + hoyV));
    cliente.push(nn(cliente[t] + hoyV - aprob - vencen));
    transito.push(nn(transito[t] + aprob - recibidas));
    inspeccion.push(nn(recibidas));
    merma.push(nn(merma[t] + (1 - p.proporcionReintegro) * inspeccion[t]));
    aprobadas.push(aprob);
    ventas.push(hoyV);
  }
  const suma = (s) => s.reduce((a, b) => a + b, 0);
  const totalAprobadas = suma(aprobadas), totalInspeccionadas = suma(inspeccion);
  const costoLogistica = Math.round(COSTO_TOTAL_CAMBIO * totalAprobadas);
  const perdidaMerma = Math.round(p.valorPrenda * (1 - p.proporcionReintegro) * totalInspeccionadas);
  const costoPrimerCambio = Math.round(COSTO_RECOGIDA * totalAprobadas);
  const margenPorUnidad = p.valorPrenda * p.margenGanancia;
  return {
    proyeccion: { dias: n, inventarioVendible: vendible, enPoderDelCliente: cliente, enTransitoInverso: transito,
      enInspeccion: inspeccion, merma, solicitudesAprobadas: aprobadas, ventas },
    financiero: { cambiosAprobados: totalAprobadas, costoLogisticaInversa: costoLogistica, perdidaPorMerma: perdidaMerma,
      costoTotalPeriodo: costoLogistica + perdidaMerma, costoPrimerCambioGratis: costoPrimerCambio,
      ventasIncrementalesNecesarias: margenPorUnidad === 0 ? Infinity : (COSTO_RECOGIDA * totalAprobadas) / margenPorUnidad },
  };
}

const responder = (f) => (...args) => new Promise((ok, falla) => setTimeout(() => {
  try { ok(structuredClone(f(...args))); } catch (e) { falla(e); }
}, 120));

export const api = {
  catalogo: responder(() => catalogo),
  pedidos: responder(pedidos),
  crearPedido: responder(crearPedido),
  crearSolicitud: responder(crearSolicitud),
  indicadores: responder(indicadores),
  reglas: responder(reglas),
  simular: responder(simular),
};
