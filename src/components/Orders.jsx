import { formatCOP } from "../lib/format.js";

export default function Orders({ orders, onOpenReturn }) {
  return (
    <>
      <div className="head">
        <h2 className="disp">Mis pedidos</h2>
        <p>Consulta el estado de tus pedidos y solicita un cambio o devolución cuando lo necesites.</p>
      </div>
      {orders.length === 0 && <div className="empty">Aún no tienes pedidos. Agrega productos desde el catálogo.</div>}
      {orders.map((order) => (
        <div className="order" key={order.id}>
          <div className="order__head">
            <div>
              <b>{order.id.slice(0, 8).toUpperCase()}</b>{" "}
              <span className="muted">· pedido del {order.fecha} · canal {order.canal}</span>
            </div>
            <b>{formatCOP(order.total)}</b>
          </div>
          {order.items.map((item) => {
            const ultima = item.solicitudes[0];
            return (
              <div key={item.id}>
                <div className="oitem">
                  <div className="info">
                    <span>{item.producto.nombre} — talla {item.talla}</span>
                    <span className="muted" style={{ fontSize: ".76rem" }}>
                      {formatCOP(item.precio)}
                      {item.cambiosPrevios ? ` · ${item.cambiosPrevios} cambio(s) previo(s)` : ""}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {ultima && (
                      <span className={"pill " + (ultima.aprobada ? "ok" : "bad")}>
                        {ultima.aprobada ? "Aprobado" : "Rechazado"}
                      </span>
                    )}
                    <button className="linkbtn" onClick={() => onOpenReturn(order.id, item.id)}>
                      {ultima ? "Nueva solicitud" : "Solicitar cambio o devolución"}
                    </button>
                  </div>
                </div>
                {ultima && (
                  <div className="verdict">
                    {ultima.aprobada
                      ? `✅ ${ultima.notas.join(" · ")}`
                      : `❌ ${ultima.reglaRechazo} — ${ultima.motivoRechazo}`}
                    <details style={{ marginTop: 6 }}>
                      <summary>Ver reglas evaluadas ({ultima.evaluaciones.length})</summary>
                      <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                        {ultima.evaluaciones.map((evaluacion, index) => (
                          <li key={index}>
                            <b>{evaluacion.reglaId}</b> {evaluacion.cumple ? "✓" : "✗"} {evaluacion.descripcion}
                            {evaluacion.nota ? ` — ${evaluacion.nota}` : ""}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}
