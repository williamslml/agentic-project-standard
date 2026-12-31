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
| Orgánico | Todos los archivos son documentos o textos | La de su trabajo; nunca una permanente | Ninguna nueva: pasan las que ya hay |

- Lo que no cambia con el nivel: la aprobación de la persona para el push, la solicitud y el merge, la revisión de secretos y la CI en verde.
- Con el historial por día, todo va en la rama del día; el nivel solo decide si hace falta la prueba.
- Un `feat` o un `fix` que cambia código lleva su prueba en el mismo commit. El filtro de commit del plugin avisa si falta; se añade antes de subir, o el cierre dice por qué no la lleva.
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

## Ejecuciones caras

Lo que consume tiempo, cupo o dinero en cada intento (evals, CI, despliegues, builds, suites largas, pruebas de extremo a extremo y lo parecido) nunca se ejecuta para descubrir errores.

- **Antes:** pasa en local lo barato que lo haría fallar (lo que ejecuta la CI: pruebas, lint, formato, validadores) y se revisa lo que no se puede probar.
- **Si falla:** se leen todos los fallos juntos, se corrigen todas las causas, también las iguales en otros sitios, se reproduce y comprueba en local, y se ejecuta una vez más.
- **Si vuelve a fallar,** se para, se explica qué pasa y se pregunta. Un fallo ajeno al cambio (red, servicio caído) se puede repetir una vez, tras leer el registro.
- No se repite lo que ya pasó con ese mismo código. Los límites de la CI en [git.md](git.md#publicar) son un máximo: esto para antes.

## Evals

<!-- Si el proyecto no tiene evals, quita este apartado. -->

Los evals informan, no están para que todo pase. Cada ejecución consume el cupo del plan o, con clave de API, se cobra; la cifra en USD es una estimación a precio de lista.

**Cuándo.** Solo si es necesario: pruebas y auditoría no responden la duda y el resultado va a cambiar una decisión. No se ejecuta mientras se construye o corrige, ni si el cambio no altera lo que mide (documentos, formato). Si no toca, se dice.

**Antes, auditoría** de todo lo que va a medir, buscando hacerlo fallar, mejor con un revisor que no lo escribió:

- La conducta que el caso ejercita, sin contradicciones ni huecos.
- El caso: petición, proyecto de partida y jueces piden lo prometido; una respuesta buena pasaría todos y una mala no.
- Pruebas, comprobaciones y CI en verde.

Se corrige todo y se audita otra vez. Con un solo error conocido no se ejecuta.

**Cómo:**

- Si toca, sin preguntar en el chat y una vez, antes de fusionar o publicar: el diálogo de la aplicación confirma el consumo. Sin diálogo (Codex o permisos saltados) lo ejecuta la persona.
- En una línea se dice cuántos casos y el tope de `docs/preferences.md`; si no hay, se pregunta y se guarda.
- El tope es por cambio, sumando todas sus ejecuciones, y es un límite, no un presupuesto. Superarlo o ejecutar lo que no es del proyecto pide permiso.
- Solo los casos afectados, una vez, sin la comparación sin plugin salvo para medir cuánto aporta, y con el tope en la orden (`--ablation none`, `--max-cost-usd`). Todos, al preparar una versión, al cambiar de modelo o si se piden.
- Los ejecuta solo la sesión principal, nunca un subagente, un hook ni la CI. Antes mira si ya se ejecutaron con ese código.
- Comprobaciones deterministas siempre que se pueda; juez de IA solo donde haga falta juicio.

**Resultados:**

- Se informa qué midió, qué falló y si importa. Decide la persona.
- Antes de culpar a la conducta se leen la respuesta y el veredicto.
- Nada se repite para mejorar la nota ni se cambia un caso para que pase. Los fallos se leen juntos, se corrige la causa y se audita; además, repetir un eval dice antes su coste y espera un sí.
- Solo se corrige sin preguntar, y no se fusiona ni publica hasta que pase, lo que demuestre que una protección falla (algo que no se deshace, se publica o expone datos); ante la duda, es protección.
- Otro caso fallado o sin ejecutar no impide publicar: se anota en la solicitud y el cierre es Comprobar, nunca Completado.

## Reglas

- Cada cambio lleva su prueba, y cada error corregido una prueba que lo reproduce.
- Una prueba por comportamiento, con un nombre que lo describa.
- Sin red real ni servicios externos en las unitarias.
- Comando: `{{TEST_COMMAND}}`.
