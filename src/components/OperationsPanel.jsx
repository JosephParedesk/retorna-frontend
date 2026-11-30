import { useEffect, useState } from "react";
import { DEFAULT_PARAMS, PARAM_CONTROLS } from "../lib/model.js";
import { formatCOP } from "../lib/format.js";
import { api } from "../lib/api.js";
import Chart from "./Chart.jsx";

// Los deslizadores disparan una petición por movimiento; se espera a que el
// usuario suelte antes de llamar al modelo.
const DEBOUNCE_MS = 250;

export default function OperationsPanel({ active }) {
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [simulation, setSimulation] = useState(null);
  const [indicators, setIndicators] = useState(null);
  const [rules, setRules] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      api.simular({ ...params, dias: 30 }).then(setSimulation).catch((e) => setError(e.message));
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [params]);

  useEffect(() => {
    api.reglas().then(setRules).catch((e) => setError(e.message));
  }, []);

  // Los indicadores salen de transacciones reales, así que se releen cada vez
  // que se entra al panel: un pedido o una solicitud nueva los mueve.
  useEffect(() => {
    if (active) {
      api.indicadores().then(setIndicators).catch((e) => setError(e.message));
    }
  }, [active]);

  if (error) {
    return <div className="empty">No se pudo consultar el backend: {error}</div>;
  }
  if (!simulation || !indicators) {
    return <div className="empty">Cargando el panel…</div>;
  }

  const { financiero } = simulation;
  const summaryStats = [
    { label: "Tasa de cambio", value: indicators.tasaCambio.toFixed(1) + "%", hint: `${indicators.solicitudes} solicitudes sobre ${indicators.unidadesVendidas} unidades vendidas` },
    { label: "Tasa de elegibilidad", value: indicators.tasaElegibilidad.toFixed(1) + "%", hint: `${indicators.solicitudesAprobadas} aprobadas` },
    { label: "Tasa de reintegro", value: indicators.tasaReintegro.toFixed(1) + "%", hint: `${indicators.unidadesVendibles} de ${indicators.unidadesRecibidas} recibidas` },
    { label: "Tasa de merma", value: indicators.tasaMerma.toFixed(1) + "%", hint: `${indicators.unidadesMerma} unidades dadas de baja` },
    { label: "Costo por cambio", value: formatCOP(indicators.costoUnitarioCambio), hint: "recogida, despacho, inspección y reacondicionamiento" },
    { label: "Costo acumulado", value: formatCOP(indicators.costoAcumulado), hint: "cambios atendidos más pérdida por merma" },
    { label: "Duración del ciclo", value: indicators.duracionCicloDias == null ? "sin datos" : indicators.duracionCicloDias.toFixed(1) + " días", hint: "de la solicitud a la inspección" },
  ];

  return (
    <>
      <div className="head">
        <h2 className="disp">Panel operativo</h2>
        <p>
          Los indicadores se calculan sobre las transacciones registradas en la base. La proyección
          y el modelo financiero corren en el backend con los supuestos que ajustes abajo.
        </p>
      </div>

      <div className="kpirow">
        {summaryStats.map((stat) => (
          <div className="kpi" key={stat.label}>
            <div className="lbl">{stat.label}</div>
            <div className="val">{stat.value}</div>
            <div className="sub">{stat.hint}</div>
          </div>
        ))}
      </div>

      <div className="panel">
        <h3>Supuestos operativos</h3>
        <div className="sliders">
          {PARAM_CONTROLS.map((control) => (
            <div className="slider" key={control.key}>
              <label>
                {control.label} <b>{control.format(params[control.key])}</b>
              </label>
              <input
                type="range"
                min={control.min}
                max={control.max}
                step={control.step}
                value={params[control.key]}
                onChange={(e) => setParams((prev) => ({ ...prev, [control.key]: +e.target.value }))}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>Proyección de flujo de unidades — 30 días</h3>
        <Chart projection={simulation.proyeccion} />
      </div>

      <div className="panel">
        <h3>Costos de cambios y devoluciones</h3>
        <div className="fin">
          <div>
            <div className="finrow"><span>Costo por cambio</span><b>{formatCOP(indicators.costoUnitarioCambio)}</b></div>
            <div className="finrow"><span>Cambios aprobados (30 días)</span><b>{Math.round(financiero.cambiosAprobados).toLocaleString("es-CO")} u</b></div>
            <div className="finrow"><span>Costo de logística inversa</span><b>{formatCOP(financiero.costoLogisticaInversa)}</b></div>
            <div className="finrow"><span>Pérdida por baja de inventario</span><b>{formatCOP(financiero.perdidaPorMerma)}</b></div>
            <div className="finrow"><span>Costo total del periodo</span><b>{formatCOP(financiero.costoTotalPeriodo)}</b></div>
          </div>
          <div>
            <div className="finrow"><span>Margen de ganancia</span><b>{(params.margenGanancia * 100).toFixed(0)}%</b></div>
            <div className="finrow"><span>Costo del primer cambio gratis</span><b>{formatCOP(financiero.costoPrimerCambioGratis)}</b></div>
            <div className="finrow"><span>Ventas incrementales necesarias</span><b>{Math.round(financiero.ventasIncrementalesNecesarias).toLocaleString("es-CO")} unidades/mes</b></div>
            <div className="verdictbox good">
              La política de primer cambio sin costo requiere ≈{" "}
              {Math.round(financiero.ventasIncrementalesNecesarias).toLocaleString("es-CO")} unidades
              adicionales/mes vendidas al margen actual para cubrir el costo de recogida de los{" "}
              {Math.round(financiero.cambiosAprobados).toLocaleString("es-CO")} cambios aprobados en el periodo.
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Reglas de aprobación automática</h3>
        <p className="muted" style={{ fontSize: ".8rem" }}>
          Las publica el motor de reglas del backend; esta tabla no puede quedar desincronizada
          de lo que realmente decide cada solicitud.
        </p>
        <div className="tablewrap">
          <table className="rules">
            <thead><tr><th>Código</th><th>Condición</th><th>Tipo</th></tr></thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.id}><td>{rule.id}</td><td>{rule.descripcion}</td><td>{rule.tipo}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
