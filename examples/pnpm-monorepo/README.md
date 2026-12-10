<div align="center">

# plataforma

**Monorepo con una API y una web que muestran precios con el mismo formato de moneda.**

<p>
<img src="https://img.shields.io/badge/node.js-20%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 20 o superior">
<img src="https://img.shields.io/badge/pnpm-10-F69220?style=for-the-badge&logo=pnpm&logoColor=white" alt="pnpm 10">
</p>

[Instalación](#instalación) · [Uso](#uso) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Node.js 20 o superior y pnpm 10.

```bash
git clone <url-del-repositorio> plataforma   # URL por definir
cd plataforma
pnpm install
cp .env.example .env
pnpm dev
```

Completa `.env` a partir de [.env.example](.env.example).

## Uso

`pnpm dev` levanta la API y la web a la vez. `GET http://localhost:3000/price` devuelve `{"price":"19.99 EUR"}`, y la web muestra ese mismo precio con el formato de `@plataforma/money`.

| Parte | Contenido |
|---|---|
| `GET /price` | Devuelve un precio de ejemplo ya formateado |
| Web | Página que muestra el precio formateado |
| `format(cents)` | Convierte céntimos en texto con dos decimales y la moneda (`1999` → `19.99 EUR`) |

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `apps/api/` | API con Fastify |
| `apps/web/` | Web con Vite |
| `packages/money/` | Formato de importes, compartido por la API y la web |
| `docs/` | Arquitectura, glosario, guías y decisiones |

Pruebas:

```bash
pnpm test                                # todos los paquetes
pnpm --filter @plataforma/money test     # solo money
```

**Licencia:** por definir.
