# @plataforma/api

Perfil: **API / backend**. Una carpeta por recurso (`src/<recurso>/`) con rutas, lógica y datos juntos; `src/shared/` solo para autenticación, configuración y errores. Una funcionalidad no importa a otra; lo compartido pasa por `shared/` o por un paquete de `packages/`.

Servidor Fastify en `src/server.js`. Lee el puerto de `PORT` (por defecto, 3000).

| Acción | Comando |
|---|---|
| Ejecutar | `pnpm --filter @plataforma/api dev` |
| Probar | `pnpm --filter @plataforma/api test` |

- Reglas de la API: `docs/guidelines/api.md` en la raíz.
- Contrato: `apps/api/docs/api/openapi.json`, con un comando de generación por definir.
- Pruebas junto al código, `<modulo>.test.js`, con `node:test`.
