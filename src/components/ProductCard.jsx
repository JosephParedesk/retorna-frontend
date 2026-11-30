import { useState } from "react";
import { formatCOP } from "../lib/format.js";

export default function ProductCard({ product, onAdd }) {
  const [selectedVariant, setSelectedVariant] = useState(null);
  const discountPercent = Math.round((1 - product.precio / product.precioOriginal) * 100);

  return (
    <div className="card">
      <div className="card__art">
        {discountPercent > 0 && <span className="badge">-{discountPercent}%</span>}
        <img src={product.imagenUrl} alt={product.nombre} loading="lazy" />
      </div>
      <div className="card__body">
        <div className="card__fit">{product.categoria} · {product.genero}</div>
        <div className="card__name">{product.nombre}</div>
        <div className="card__price">
          <b>{formatCOP(product.precio)}</b>
          <s>{formatCOP(product.precioOriginal)}</s>
        </div>
        <div className="sizes">
          {product.variantes.map((variant) => (
            <button
              key={variant.id}
              className={variant.id === selectedVariant ? "sel" : ""}
              disabled={variant.stock === 0}
              title={variant.stock === 0 ? "Agotada" : `${variant.stock} disponibles`}
              onClick={() => setSelectedVariant(variant.id)}
            >
              {variant.talla}
            </button>
          ))}
        </div>
        <button className="addbtn" disabled={!selectedVariant} onClick={() => onAdd(selectedVariant)}>
          {selectedVariant ? "Agregar al pedido" : "Elige una talla"}
        </button>
      </div>
    </div>
  );
}
