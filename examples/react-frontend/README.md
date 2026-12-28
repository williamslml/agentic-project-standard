<div align="center">

# panel-pedidos

**Panel web que muestra los pedidos de una API con su cliente y su total.**

[Instalación](#instalación) · [Uso](#uso) · [Seguridad](#seguridad) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Node.js 20 o superior con npm, y la URL de la API de pedidos.

```bash
npm install
cp .env.example .env
npm run dev
```

Antes de `npm run dev`, completa `VITE_API_URL` en `.env`: [.env.example](.env.example) explica cada variable.

## Uso

Abre la dirección que muestra `npm run dev`. La página pide `GET <VITE_API_URL>/orders` y lista cada pedido como `cliente: total EUR`.

Para hacerlo paso a paso, sigue la [guía de uso](docs/user-guide.md).

## Seguridad

Todo lo que empieza por `VITE_` se incluye en el paquete del navegador y cualquiera puede verlo, así que ahí nunca va un secreto.

| Dato | Lugar |
|---|---|
| URL de la API | `VITE_API_URL` en `.env` |
| Pedidos (cliente y total) | Solo en memoria del navegador, mientras la página está abierta |

El panel no guarda credenciales ni autentica a quien lo usa ni comprueba permisos. Los detalles están en [security.md](docs/guidelines/security.md).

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
