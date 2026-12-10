# @plataforma/web

Perfil: **Frontend**. Una carpeta por funcionalidad o página (`src/<funcionalidad>/`) con componentes, lógica y estado; `src/shared/ui/` solo para lo usado en dos o más. Una funcionalidad no importa componentes internos de otra; solo lo publicado en `shared/ui/`.

Web con Vite; punto de entrada `src/main.js`.

| Acción | Comando |
|---|---|
| Ejecutar | `pnpm --filter @plataforma/web dev` |
| Probar | `pnpm --filter @plataforma/web test` |
| Compilar | `pnpm --filter @plataforma/web build` |

- Reglas: `docs/guidelines/frontend.md` y `docs/guidelines/design.md` en la raíz.
- Pruebas junto al código, `<modulo>.test.js`, con Vitest.
