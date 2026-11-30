import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import Catalog from "./components/Catalog.jsx";
import CartDrawer from "./components/CartDrawer.jsx";
import Orders from "./components/Orders.jsx";
import ReturnModal from "./components/ReturnModal.jsx";
import OperationsPanel from "./components/OperationsPanel.jsx";
import Toast from "./components/Toast.jsx";
import Footer from "./components/Footer.jsx";
import { useLocalStorage } from "./lib/useLocalStorage.js";
import { api } from "./lib/api.js";
import { STORAGE_KEYS, VIEWS } from "./lib/constants.js";

const TOAST_DURATION_MS = 3200;

export default function App() {
  const [view, setView] = useState(VIEWS.CATALOG);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cartLines, setCartLines] = useLocalStorage(STORAGE_KEYS.CART, []);
  const [isCartOpen, setCartOpen] = useState(false);
  const [returnTarget, setReturnTarget] = useState(null); // {orderId, itemId}
  const [toastMessage, setToastMessage] = useState("");
  const toastTimer = useRef(null);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(""), TOAST_DURATION_MS);
  }, []);

  const refreshOrders = useCallback(
    () => api.pedidos().then(setOrders).catch((error) => showToast(error.message)),
    [showToast]
  );

  useEffect(() => {
    document.title = "Retorna — Cambios y devoluciones";
    api.catalogo().then(setProducts).catch((error) => showToast(error.message));
    refreshOrders();
  }, [refreshOrders, showToast]);

  // El carrito guarda ids de variante; el resto se resuelve contra el catálogo.
  const variantIndex = useMemo(() => {
    const index = new Map();
    products.forEach((product) =>
      product.variantes.forEach((variant) => index.set(variant.id, { product, variant }))
    );
    return index;
  }, [products]);

  function addToCart(varianteId) {
    setCartLines((lines) => [...lines, { varianteId, cantidad: 1 }]);
    showToast("Agregado a tu pedido · talla " + variantIndex.get(varianteId).variant.talla);
  }

  function removeCartLine(index) {
    setCartLines((lines) => lines.filter((_, i) => i !== index));
  }

  /** @returns true si el pedido quedó registrado, para que el carrito se reinicie. */
  async function checkout(fecha) {
    try {
      const order = await api.crearPedido({ fecha, items: cartLines });
      setCartLines([]);
      setCartOpen(false);
      setView(VIEWS.ORDERS);
      await refreshOrders();
      showToast(`Pedido confirmado con fecha ${order.fecha}`);
      return true;
    } catch (error) {
      showToast(error.message);
      return false;
    }
  }

  async function submitChangeRequest(request) {
    try {
      const result = await api.crearSolicitud({ ...request, itemPedidoId: returnTarget.itemId });
      setReturnTarget(null);
      await refreshOrders();
      showToast(result.aprobada ? "Solicitud aprobada" : `Rechazada (${result.reglaRechazo}): ${result.motivoRechazo}`);
    } catch (error) {
      showToast(error.message);
    }
  }

  const cartCount = cartLines.reduce((sum, line) => sum + line.cantidad, 0);
  const targetOrder = returnTarget ? orders.find((order) => order.id === returnTarget.orderId) : null;
  const targetItem = targetOrder?.items.find((item) => item.id === returnTarget.itemId);

  return (
    <>
      <Header view={view} onChangeView={setView} cartCount={cartCount} onOpenCart={() => setCartOpen(true)} />
      <main>
        <section className={"view" + (view === VIEWS.CATALOG ? " active" : "")}>
          <Catalog products={products} onAdd={addToCart} />
        </section>
        <section className={"view" + (view === VIEWS.ORDERS ? " active" : "")}>
          <Orders
            orders={orders}
            onOpenReturn={(orderId, itemId) => setReturnTarget({ orderId, itemId })}
          />
        </section>
        <section className={"view" + (view === VIEWS.OPERATIONS ? " active" : "")}>
          <OperationsPanel active={view === VIEWS.OPERATIONS} />
        </section>
      </main>
      <Footer />

      <CartDrawer
        open={isCartOpen}
        lines={cartLines}
        variantIndex={variantIndex}
        onRemoveLine={removeCartLine}
        onClose={() => setCartOpen(false)}
        onCheckout={checkout}
      />
      {targetItem && (
        <ReturnModal
          item={targetItem}
          onClose={() => setReturnTarget(null)}
          onSubmit={submitChangeRequest}
        />
      )}
      <Toast message={toastMessage} />
    </>
  );
}
