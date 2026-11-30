import { VIEWS } from "../lib/constants.js";

const TABS = [
  [VIEWS.CATALOG, "Catálogo"],
  [VIEWS.ORDERS, "Mis pedidos"],
  [VIEWS.OPERATIONS, "Panel operativo"],
];

export default function Header({ view, onChangeView, cartCount, onOpenCart }) {
  return (
    <header className="top">
      <div className="topbar">
        <div className="wordmark"><img src="/logo.svg" alt="" width="28" height="28" />Retorna</div>
        <nav className="tabs">
          {TABS.map(([key, label]) => (
            <button key={key} className={view === key ? "active" : ""} onClick={() => onChangeView(key)}>
              {label}
            </button>
          ))}
        </nav>
        <button className="cartbtn" onClick={onOpenCart}>🛍 <span>{cartCount}</span></button>
      </div>
    </header>
  );
}
