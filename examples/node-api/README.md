<div align="center">

# tienda-api

**Una API que gestiona los pedidos y los usuarios de una tienda en línea.**

<p>
  <img src="https://img.shields.io/badge/licencia-por_definir-6b7280?style=for-the-badge" alt="Licencia por definir">
  <img src="https://img.shields.io/badge/node-22_o_superior-22c55e?style=for-the-badge" alt="Node.js 22 o superior">
  <a href="https://github.com/williamslml/agentic-project-standard"><img src="https://img.shields.io/badge/agentic--project--standard-0.1.0-2563eb?style=for-the-badge" alt="agentic-project-standard 0.1.0"></a>
</p>

[Instalación](#instalación) · [Uso](#uso) · [Seguridad](#seguridad) · [Desarrollo](#desarrollo)

</div>

---

> Ejemplo de un proyecto con agentic-project-standard aplicado. Las acciones de los flujos se fijaron a su última versión el día en que se generó; en un proyecto real, Dependabot las mantiene al día. Las skills copiadas (Ponytail y Archify) no se incluyen.

## Instalación

Necesitas Node.js 22 o superior.

```bash
git clone https://github.com/ejemplo/tienda-api.git
cd tienda-api
npm install
cp .env.example .env
npm run dev
```

Completa `.env` a partir de [.env.example](.env.example).

## Uso

Pide la lista de pedidos con `curl http://localhost:3000/orders` y recibes un JSON con todos los pedidos. El contrato completo está en [openapi.json](docs/api/openapi.json).

| Parte | Contenido |
|---|---|
| `/orders` | Pedidos: listar |
| `/users` | Usuarios: listar |

## Seguridad

La API solo lee y devuelve datos; no guarda contraseñas ni datos de pago.

| Dato | Lugar |
|---|---|
| Pedidos y usuarios | En la base de datos del servidor |
| Configuración | En `.env`, fuera del repositorio |

No registra datos personales en los registros. Los detalles están en [security.md](docs/guidelines/security.md).

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `src/` | Un recurso por carpeta, con sus rutas: `orders/` y `users/` |
| `tests/unit/` | Pruebas unitarias |
| `scripts/` | El generador del contrato de la API |
| `docs/` | Glosario, guías, decisiones, lecciones, arquitectura y contrato de la API |

Pruebas:

```bash
npm test                 # pruebas unitarias
npm run test:coverage    # con cobertura
```

**Licencia:** por definir.
