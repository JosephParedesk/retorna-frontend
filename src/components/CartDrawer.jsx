import { useState } from "react";
import { formatCOP } from "../lib/format.js";

const HOY = new Date().toISOString().slice(0, 10);

export default function CartDrawer({ open, lines, variantIndex, onRemoveLine, onClose, onCheckout }) {
  const [fecha, setFecha] = useState(HOY);

  // El siguiente pedido arranca en hoy en vez de heredar la fecha retroactiva
  // del anterior, pero solo si este se confirmó: si el backend lo rechazó, la
  // fecha que el usuario eligió sigue ahí.
  async function confirmar() {
    if (await onCheckout(fecha)) setFecha(HOY);
  }
  const resueltas = lines.map((line) => ({ ...line, ...variantIndex.get(line.varianteId) }));
  const total = resueltas.reduce((sum, line) => sum + (line.product?.precio ?? 0) * line.cantidad, 0);

  return (
    <>
      <div className={"drawer-backdrop" + (open ? " open" : "")} onClick={onClose} />
      <div className={"drawer" + (open ? " open" : "")}>
        <div className="drawer__head">
          <h3 className="disp">Tu pedido</h3>
          <button onClick={onClose}>✕</button>
        </div>
        <div className="drawer__items">
          {lines.length === 0 && <div className="empty">Tu pedido está vacío.</div>}
          {resueltas.map((line, index) => (
            <div className="cartrow" key={index}>
              <span>
                {line.product?.nombre ?? "Producto no disponible"}
                <br />
                <span style={{ color: "var(--muted)", fontSize: ".78rem" }}>
                  Talla {line.variant?.talla} · {formatCOP(line.product?.precio ?? 0)}
                </span>
              </span>
              <button className="x" onClick={() => onRemoveLine(index)}>Quitar</button>
            </div>
          ))}
        </div>
        <div className="drawer__foot">
          <div className="field">
            <label>
              Fecha del pedido
              <span style={{ color: "var(--muted)", fontWeight: 400 }}>
                {" "}— la ventana de cambio se cuenta desde aquí
              </span>
            </label>
            <input type="date" max={HOY} value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="tot"><span>Total</span><span>{formatCOP(total)}</span></div>
          <button className="primary" disabled={lines.length === 0} onClick={confirmar}>
            Confirmar pedido
          </button>
        </div>
      </div>
    </>
  );
}
