import { useState } from "react";
import { CATALOG_FILTERS } from "../data/products.js";
import ProductCard from "./ProductCard.jsx";

export default function Catalog({ products, onAdd }) {
  const [filter, setFilter] = useState("todos");
  const visibleProducts = products.filter(
    (product) => filter === "todos" || filter === product.genero || filter === product.categoria
  );

  return (
    <>
      <div className="hero">
        <div>
          <h1 className="disp">CAMBIOS Y<br /><em>DEVOLUCIONES</em></h1>
          <p>Compra tus prendas y resuelve cualquier cambio o devolución en minutos: sin filas, sin letra pequeña, con seguimiento completo de tu solicitud.</p>
        </div>
        <div className="stat-strip">
          <div><b>30 / 60</b><span>días de ventana (calzado / prendas en campaña)</span></div>
          <div><b>85%</b><span>tasa de aprobación promedio</span></div>
          <div><b>{products.length}</b><span>referencias disponibles</span></div>
        </div>
      </div>

      <div className="head">
        <h2 className="disp">Catálogo</h2>
        <p>Colección Brisa. Elige tu talla y agrega al pedido.</p>
      </div>
      <div className="filters">
        {CATALOG_FILTERS.map((f) => (
          <button key={f} className={"chip" + (f === filter ? " active" : "")} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      {products.length === 0 && <div className="empty">Cargando el catálogo…</div>}
      <div className="grid">
        {visibleProducts.map((product) => (
          <ProductCard key={product.id} product={product} onAdd={onAdd} />
        ))}
      </div>
    </>
  );
}
