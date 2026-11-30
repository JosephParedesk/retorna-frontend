# Retorna — frontend

Interfaz de **Retorna**, un sistema de cambios y devoluciones para el canal en línea de
**Lumbre**, una tienda de moda ficticia: catálogo, carrito, pedidos, solicitud de cambio o
devolución con seguimiento, y un panel operativo con indicadores y simulación del flujo.

**Stack:** React · Vite · CSS propio con tema claro/oscuro.

**Este front no decide nada.** El catálogo, los pedidos, el motor de reglas (R01–R30), los
indicadores y el modelo dinámico viven en
[retorna-backend](https://github.com/JosephParedesk/retorna-backend). Aquí solo quedan la
interfaz y el carrito, que es intención de compra y no un pedido.

## Correr en local

Hacen falta dos terminales. En la primera, el backend (ver su README):

```powershell
cd retorna-backend; $env:DB_PASSWORD='tu_clave'; .\mvnw.cmd spring-boot:run
```

En la segunda, el front:

```powershell
cd retorna-frontend; npm install; npm run dev
```

Abre `http://localhost:5173`. Vite redirige `/api` a `http://localhost:8080`, así que no hay
que configurar ninguna URL.

## Estructura

- `src/lib/api.js` — único punto de contacto con el backend
- `src/lib/model.js` — etiquetas y controles del panel; las ecuaciones están en el backend
- `src/components/` — catálogo, carrito, pedidos, modal de solicitud, tablero analítico

## Probar las reglas

La ventana de cambio se cuenta desde la fecha del pedido, no desde un deslizador. Para ver
un rechazo por vencimiento, pon una fecha de hace más de 30 días al confirmar el pedido.

- Talla `XS` de la referencia LB-002 y talla `36` de LB-020 están agotadas: sirven para ver
  la regla R26.
- Elegir la ciudad "Tunja" degrada la modalidad a domicilio (R27).
- El primer cambio de cada ítem no cuesta envío; el segundo sí (R07 frente a R21).

## Build de producción

```bash
npm run build
npm run preview
```

## Demo sin backend

Con `VITE_DEMO=1` el frontend no llama a la API: usa `src/demo/api.js`, que reproduce en el navegador el motor de reglas y el modelo dinámico del backend y guarda los pedidos en `localStorage`. Es lo que se publica en Vercel (ver `vercel.json`).

```bash
VITE_DEMO=1 npm run build
```
