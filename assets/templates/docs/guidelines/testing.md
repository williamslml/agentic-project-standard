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

Los evals informan; no están para que todo pase. Uno se ejecuta cuando su resultado vaya a cambiar una decisión, y lo más pequeño que la responda.

**Mientras se construye:** bastan las pruebas y comprobaciones del proyecto, que deben pasar siempre. Nada de evals sobre algo a medias o que espera a la persona. Para ajustar una conducta ya escrita vale su caso, una vez y sin la comparación sin plugin.

**Solo, sin preguntar,** antes de publicar. Hace falta todo esto: lo pedido está hecho y nada depende de la persona, las pruebas pasan con ese código, el cambio puede alterar lo que miden, no se ejecutaron ya sin cambios posteriores y caben en el tope de coste de `docs/preferences.md`.

**Cómo:**

- En una línea se dice cuántos casos y el tope, y se sigue.
- Solo los casos que el cambio puede afectar, una vez cada uno. Todos, al preparar una versión, al cambiar de modelo o si se piden.
- Sin tope definido, se pregunta una vez y se guarda en las preferencias. Es un límite, no un presupuesto.
- Superarlo, o ejecutar casos o scripts que no son del proyecto, pide permiso.
- Nunca desde un hook tras cada edición o respuesta.
- Comprobaciones deterministas siempre que se pueda y juez de IA solo donde haga falta juicio.

**Resultados:**

- Se informa qué midió, qué pasó, qué falló y si importa. Decide la persona.
- Antes de culpar a la conducta se leen la respuesta y el veredicto. Si lo mal escrito es el caso, se dice.
- Nada se corrige ni se repite solo para mejorar la puntuación, ni se cambia un caso para que pase.
- Solo se corrige sin preguntar, y no se sube hasta que pase, lo que demuestre que una protección falla (algo que no se deshace, se publica o expone datos). Se decide por lo que mide el caso; ante la duda, es protección.
- Se repite solo si el resultado va a cambiar una decisión, como mucho dos veces y dentro del tope. Si la protección sigue fallando, se explica por qué y se pregunta.
- Otro caso fallado o sin ejecutar no impide publicar: se anota en la solicitud.
- No añaden diálogos ni detienen otro trabajo que pueda avanzar.
- Si algo quedó sin ejecutar, el cierre es Comprobar y dice qué falta, nunca Completado.

## Reglas

- Cada cambio lleva su prueba, y cada error corregido una prueba que lo reproduce.
- Una prueba por comportamiento, con un nombre que lo describa.
- Sin red real ni servicios externos en las unitarias.
- Comando: `{{TEST_COMMAND}}`.
