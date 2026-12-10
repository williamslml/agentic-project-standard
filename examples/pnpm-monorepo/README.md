<div align="center">

# plataforma

**Monorepo con una API, una web y una librería compartida que da formato a importes en euros.**

<p>
<a href="https://github.com/williamslml/agentic-project-standard"><img src="https://img.shields.io/badge/agentic--project--standard-0.1.0-2563eb?style=for-the-badge" alt="agentic-project-standard"></a>
</p>

[Instalación](#instalación) · [Uso](#uso) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Node.js y pnpm 10.

```bash
git clone <url-del-repositorio> plataforma
cd plataforma
pnpm install
pnpm -r --parallel dev
```

Completa `.env` a partir de [.env.example](.env.example).

## Uso

La API responde en `http://localhost:3000/price` con un precio ya formateado (`{"price":"19.99 EUR"}`), y la web muestra ese mismo importe en la página.

| Parte | Contenido |
|---|---|
| `apps/api` | API con Fastify; ruta `GET /price` |
| `apps/web` | Interfaz con Vite |
| `packages/money` | `format(cents)`: convierte céntimos en un texto con dos decimales y `EUR` |

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `apps/` | Aplicaciones: `api` y `web` |
| `packages/` | Código compartido: `money` |
| `docs/` | Arquitectura, glosario, decisiones, lecciones y guías |

Pruebas:

```bash
pnpm test                                # todos los paquetes
pnpm --filter @plataforma/money test     # librería
pnpm --filter @plataforma/api test       # API
pnpm --filter @plataforma/web test       # web
```

**Licencia:** por definir.
