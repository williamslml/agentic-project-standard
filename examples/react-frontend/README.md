<div align="center">

# panel-pedidos

**Panel web que muestra los pedidos de una API con su cliente y su total.**

<p>
<img alt="Licencia: por definir" src="https://img.shields.io/badge/licencia-por%20definir-lightgrey?style=for-the-badge">
<img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black">
<img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white">
</p>

[Instalación](#instalación) · [Uso](#uso) · [Seguridad](#seguridad) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Node.js 18 o superior con npm, y la URL de la API de pedidos.

```bash
npm install
cp .env.example .env   # y rellena VITE_API_URL
npm run dev
```

Completa `.env` a partir de [.env.example](.env.example).

## Uso

Abre la dirección que muestra `npm run dev`. La página pide `GET <VITE_API_URL>/orders` y lista cada pedido como `cliente: total EUR`.

| Parte | Contenido |
|---|---|
| Pedidos | Página `OrdersPage`: lista de pedidos con su cliente y su total |
| API de pedidos | `fetchOrders()` en `src/features/orders/api.js` |
| Total | `total()` en `src/features/orders/total.js`: suma los totales de una lista de pedidos |

## Seguridad

El panel no guarda credenciales ni datos: lee los pedidos de la API cada vez que se abre. Todo lo que empieza por `VITE_` se incluye en el paquete del navegador y cualquiera puede verlo, así que ahí nunca va un secreto.

| Dato | Lugar |
|---|---|
| URL de la API | `VITE_API_URL` en `.env` |
| Pedidos (cliente y total) | Solo en memoria del navegador, mientras la página está abierta |

El panel no autentica a quien lo usa ni comprueba permisos. Los detalles están en [security.md](docs/guidelines/security.md).

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `src/` | Punto de entrada (`main.jsx`) |
| `src/features/orders/` | Funcionalidad de pedidos: página, llamada a la API, cálculo del total y sus pruebas |
| `docs/` | Arquitectura, glosario, decisiones, lecciones, guías y procedimientos |

Pruebas:

```bash
npm test  # pruebas unitarias con Vitest
```

**Licencia:** por definir.
