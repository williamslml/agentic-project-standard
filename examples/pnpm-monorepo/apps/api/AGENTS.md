<!-- agentic-project-standard:start -->
## Paquete `@plataforma/api`

Perfil: **API / backend**. Una carpeta por recurso (`src/features/<recurso>/`) con rutas, lógica y datos juntos; `src/shared/` solo para autenticación, configuración y errores. Una funcionalidad no importa a otra; lo compartido pasa por `shared/`. Del resto del monorepo solo importa paquetes de `packages/`.

Servidor Fastify en `src/server.js`. Lee `PORT` del entorno ([.env.example](../../.env.example)).

### Comandos

| Acción | Comando |
|---|---|
| Ejecutar | `pnpm --filter @plataforma/api dev` |
| Probar | `pnpm --filter @plataforma/api test` |

- Pruebas: junto al código, `<modulo>.test.js`, con `node:test`.
- Contrato: `docs/api/openapi.json` en este paquete, por definir (aún no hay comando que lo genere).
- Reglas: [docs/guidelines/api.md](../../docs/guidelines/api.md) y el resto de `docs/guidelines/` de la raíz.
<!-- agentic-project-standard:end -->
