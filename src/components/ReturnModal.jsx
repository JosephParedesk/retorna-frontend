import { useState } from "react";
import { CITIES_WITH_STORE_PICKUP } from "../lib/constants.js";

// Solo lo que el cliente puede declarar. La categoría, el precio, el stock, los
// cambios previos, los días transcurridos y las campañas vigentes los resuelve
// el backend contra la base: si llegaran del formulario, decidirían la
// aprobación desde el navegador.
const INITIAL_FORM = {
  motivo: "talla",
  varianteDestinoId: "",
  sinUso: true,
  etiquetaOriginal: true,
  soporte: "factura",
  modalidad: "domicilio",
  ciudad: CITIES_WITH_STORE_PICKUP[0],
};

export default function ReturnModal({ item, onClose, onSubmit }) {
  const [form, setForm] = useState(INITIAL_FORM);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal__head">
          <h3 className="disp">Solicitar cambio / devolución</h3>
          <button onClick={onClose}>✕</button>
        </div>
        <div className="modal__body">
          <div className="field">
            <label>Prenda</label>
            <div>{item.producto.nombre} — talla {item.talla} · {item.cambiosPrevios} cambio(s) previo(s)</div>
          </div>
          <div className="field">
            <label>Motivo</label>
            <select value={form.motivo} onChange={(e) => setField("motivo", e.target.value)}>
              <option value="talla">Cambio de talla</option>
              <option value="no_me_gusto">No me gustó / cambio de referencia</option>
              <option value="defecto">Defecto de fábrica</option>
              <option value="garantia">Garantía</option>
            </select>
          </div>
          <div className="field">
            <label>Talla que quieres recibir</label>
            <select value={form.varianteDestinoId} onChange={(e) => setField("varianteDestinoId", e.target.value)}>
              <option value="">Devolución (no quiero otra talla)</option>
              {item.producto.variantes.map((variante) => (
                <option key={variante.id} value={variante.id}>
                  Talla {variante.talla}{variante.stock === 0 ? " (agotada)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Estado de la prenda</label>
            <div className="radiorow">
              <label><input type="radio" checked={form.sinUso} onChange={() => setField("sinUso", true)} /> Sin uso</label>
              <label><input type="radio" checked={!form.sinUso} onChange={() => setField("sinUso", false)} /> Usada</label>
            </div>
          </div>
          <div className="field">
            <label>Etiqueta original</label>
            <div className="radiorow">
              <label><input type="radio" checked={form.etiquetaOriginal} onChange={() => setField("etiquetaOriginal", true)} /> La conservo</label>
              <label><input type="radio" checked={!form.etiquetaOriginal} onChange={() => setField("etiquetaOriginal", false)} /> No la tengo</label>
            </div>
          </div>
          <div className="field">
            <label>Soporte de compra</label>
            <select value={form.soporte} onChange={(e) => setField("soporte", e.target.value)}>
              <option value="factura">Factura</option>
              <option value="certificado">Certificado de cambio</option>
              <option value="ninguno">No tengo soporte</option>
            </select>
          </div>
          <div className="field">
            <label>Modalidad de recogida</label>
            <select value={form.modalidad} onChange={(e) => setField("modalidad", e.target.value)}>
              <option value="domicilio">Domicilio ($7.000 si aplica)</option>
              <option value="recogida_tienda">Recogida en tienda ($5.000 si aplica)</option>
            </select>
          </div>
          <div className="field">
            <label>Ciudad</label>
            <select value={form.ciudad} onChange={(e) => setField("ciudad", e.target.value)}>
              {CITIES_WITH_STORE_PICKUP.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
              <option value="Tunja">Tunja (sin tienda propia)</option>
            </select>
          </div>
        </div>
        <div className="modal__foot">
          <button className="primary" onClick={() => onSubmit(form)}>Evaluar solicitud</button>
        </div>
      </div>
    </div>
  );
}
