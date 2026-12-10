<!-- agentic-project-standard:start -->
## Paquete `@plataforma/web`

Perfil: **Frontend**. Una carpeta por funcionalidad o página (`src/features/<funcionalidad>/`) con componentes, lógica y estado; `src/shared/ui/` solo para lo usado en dos o más. Una funcionalidad no importa componentes internos de otra; solo lo publicado en `shared/ui/`. Del resto del monorepo solo importa paquetes de `packages/`.

Interfaz con Vite; punto de entrada en `src/main.js`.

### Comandos

| Acción | Comando |
|---|---|
| Ejecutar | `pnpm --filter @plataforma/web dev` |
| Probar | `pnpm --filter @plataforma/web test` |
| Compilar | `pnpm --filter @plataforma/web build` |

- Pruebas: junto al código, `<modulo>.test.js`, con Vitest.
- Reglas: [docs/guidelines/frontend.md](../../docs/guidelines/frontend.md), [design.md](../../docs/guidelines/design.md) y el resto de `docs/guidelines/` de la raíz.
<!-- agentic-project-standard:end -->
