# Pruebas

Qué se prueba en este proyecto y cómo.

## Qué se prueba

<!-- Qué lleva prueba siempre (lógica de negocio, rutas de la API) y qué no (código generado, configuración). -->
Por definir.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
{{TESTING_TYPES}}

## Ceremonia según el riesgo

Cuánta ceremonia pide un cambio depende de su riesgo (ODD). Hay dos niveles:

| Nivel | Cuándo | Rama | Prueba |
|---|---|---|---|
| Completo | El cambio toca algo de la lista de alto riesgo | Su propia rama, desde la principal | Escrita antes y vista fallar |
| Orgánico | Todos los archivos son documentos o textos | La rama abierta, si hay una; nunca la principal | Ninguna nueva: pasan las que ya hay |

- Lo que no cambia con el nivel: la aprobación de la persona para el push, la solicitud y el merge, la revisión de secretos y la CI en verde.
- Con el historial por día, todo va en la rama del día; el nivel solo decide si hace falta la prueba.
- Un `feat` o un `fix` que cambia código lleva su prueba en el mismo commit. El filtro de commit del plugin lo comprueba; saltarlo lo decide la persona en el diálogo.
- Ante la duda, nivel completo.

### Alto riesgo

Lista cerrada: lo que no figura aquí es de bajo riesgo.

- **Código que se ejecuta:** archivos `.js`, `.ts`, `.py`, `.go`, `.rs`, `.java`, `.cs`, `.sh` y `.ps1`.
- **Dependencias:** `package.json`, `package-lock.json`, `pyproject.toml`, `requirements.txt`, `go.mod`, `Cargo.toml`, `pom.xml`, `composer.json` y `Gemfile`, con sus archivos de bloqueo.
- **Secretos y variables:** `.env`, `.env.production`, `*.pem` y `*.key`; el ejemplo `.env.example` no cuenta.
- **CI y publicación:** `.github/workflows/`, `.github/dependabot.yml` y `release-please-config.json`.
- **Hooks y ajustes de los asistentes:** `hooks/`, `.claude/settings.json`, `.codex/` y `.mcp.json`.
- **Despliegue e infraestructura:** `Dockerfile`, `compose.yaml`, `Makefile`, `infra/` y `*.tf`.
- **Base de datos:** `migrations/`, `schema.prisma` y `*.sql`.
- **Contrato público:** `docs/api/openapi.json`.
- **Reglas del asistente y de la comunidad:** `AGENTS.md`, `CLAUDE.md`, `docs/guidelines/`, `.github/CODEOWNERS` y `.github/SECURITY.md`.
- **Un cambio incompatible:** el que lleva `!` tras el tipo del commit.

## Evals

<!-- Si el proyecto no tiene evals, quita este apartado. -->

Un eval se ejecuta cuando su resultado vaya a cambiar una decisión, y lo más pequeño que la responda.

- **Mientras se construye:** bastan las pruebas y comprobaciones, que no se relajan. Nada de evals sobre algo a medias o que espera a la persona. Para ajustar una conducta ya escrita vale su caso, una vez y sin la comparación sin plugin.
- **Solo, sin preguntar:** antes de proponer el push, cuando lo pedido está hecho y nada depende de la persona, las pruebas pasan, el cambio puede alterar lo que miden, no se ejecutaron ya sin cambios posteriores y caben en el tope de coste de `docs/preferences.md`. El asistente lo dice en una línea (cuántos casos y el tope) y sigue.
- **Cuáles:** los que el cambio puede afectar, tres veces cada uno salvo que haga falta más. Todos, al preparar una versión, al cambiar de modelo o si se piden. Nunca desde un hook tras cada edición o respuesta.
- **Permiso:** sin tope definido, se pregunta una vez y se guarda en las preferencias. Superarlo, o ejecutar casos o scripts que no son del proyecto, pide permiso.
- **Si falla:** se lee la respuesta y el veredicto para saber si falla la conducta o la comprobación; se corrige y se repite solo ese caso, como mucho dos veces, y después se explica y se pregunta.
- **Cierre:** comprobaciones deterministas siempre que se pueda y juez de IA solo donde haga falta juicio. Si algo quedó sin ejecutar, es Comprobar y dice qué falta, nunca Completado.

## Reglas

- Cada cambio lleva su prueba, y cada error corregido una prueba que lo reproduce.
- Una prueba por comportamiento, con un nombre que lo describa.
- Sin red real ni servicios externos en las unitarias.
- Comando: `{{TEST_COMMAND}}`.
