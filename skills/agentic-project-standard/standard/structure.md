# Estructura del proyecto

## Reglas comunes

- **Nombres de estructura en inglés estándar:** `src/`, `tests/`, `docs/`, `features/`, `packages/`, `apps/`. Es lo que esperan las herramientas y cualquier persona nueva.
- **Nombres de dominio en el idioma que ya usa el código:** si el código nombra en inglés, `src/features/pricing/`; si nombra en español, `src/features/precios/`. Nunca se mezclan en un mismo repositorio. En un proyecto nuevo, inglés.
- **Contenido en el idioma del equipo.** Un README o un ADR en español dentro de carpetas con nombres en inglés es lo esperado.
- **Por funcionalidad, no por capa técnica.** Una carpeta por funcionalidad con todo lo suyo junto, en lugar de `controllers/`, `services/` y `models/` repetidos en el primer nivel.
- **Un punto de entrada público por funcionalidad** (`index.ts`, `__init__.py`, `mod.rs`). Lo demás es interno y no se importa desde fuera.
- **Minúsculas y plural para colecciones** (`features/`, `packages/`). Cada funcionalidad en `kebab-case` o `snake_case`, según lo que ya use el proyecto. Nunca ambos.
- **Lenguajes con paquetes** (Java, Kotlin, C#, Go): se respeta la raíz que exige su herramienta (`src/main/java/<paquete>/<funcionalidad>/`) y su convención de nombres.
- **El código existente no se mueve para cumplir el estándar.** La estructura se aplica a lo nuevo. Una reorganización es un cambio propio, con su ADR.

## Nombres estándar de carpetas

Cuando una carpeta cumple una de estas funciones, lleva este nombre. Si el framework exige otro (`app/` en Next.js o Rails, `src/main/java` en Maven), manda el del framework.

| Carpeta | Para qué |
|---|---|
| `src/` | Código fuente |
| `tests/` | Pruebas, cuando el lenguaje no las pone junto al código ([Pruebas](#pruebas)) |
| `docs/` | Documentación del proyecto ([Documentos en `docs/`](#documentos-en-docs)) |
| `scripts/` | Guiones de desarrollo y mantenimiento que no forman parte del producto |
| `config/` | Configuración por entorno, sin secretos |
| `public/` o `static/` | Archivos que se sirven tal cual (imágenes, favicon), según el framework |
| `assets/` | Recursos que se procesan al compilar (imágenes, fuentes, estilos) |
| `bin/` | Puntos de entrada ejecutables |
| `examples/` | Ejemplos de uso, en librerías |
| `migrations/` | Cambios de esquema de la base de datos, numerados o con fecha |
| `infra/` | Infraestructura como código, si vive en el mismo repositorio |
| `.github/` | Plantillas de issues y solicitudes de cambios, flujos de CI y Dependabot |

Nunca en el repositorio: dependencias instaladas (`node_modules/`, `.venv/`, `vendor/` de Composer), compilados (`dist/`, `build/`, `target/`, `bin/` y `obj/` de .NET), cachés y `.env`. Van en `.gitignore`.

## Documentos en `docs/`

| Ruta | Contenido |
|---|---|
| `docs/adr/` | Decisiones de arquitectura ([documents.md](documents.md#adr)) |
| `docs/lessons/` | Lecciones aprendidas ([documents.md](documents.md#lecciones)) |
| `docs/runbooks/` | Procedimientos que alguien repite ([documents.md](documents.md#runbooks)) |
| `docs/architecture.md` | Mapa de módulos y dependencias ([documents.md](documents.md#arquitectura)) |
| `docs/api/openapi.json` | Contrato de la API, en proyectos con API ([documents.md](documents.md#openapi)) |
| `docs/guides/` | Guías para quien usa o desarrolla el proyecto, una por tarea (`desplegar.md`, `configurar-entorno.md`) |
| `docs/images/` | Imágenes que usan los documentos |

Los nombres de archivo van en `kebab-case`, en el idioma del contenido. `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `AGENTS.md` y `CLAUDE.md` van en la raíz, con ese nombre exacto.

## Pruebas

**Dónde van y cómo se nombran**, según la convención de cada lenguaje:

| Lenguaje | Ubicación | Nombre del archivo |
|---|---|---|
| Python | `tests/`, con la misma estructura que `src/` | `test_<modulo>.py` |
| JavaScript y TypeScript | Junto al código o en `tests/`; se sigue lo que ya use el proyecto | `<modulo>.test.ts` (o `.spec.ts` si el framework lo usa, como Angular) |
| Go | Junto al código, en el mismo paquete | `<archivo>_test.go` |
| Rust | Unitarias en el mismo archivo (`mod tests`); integración en `tests/` | `tests/<tema>.rs` |
| Java y Kotlin | `src/test/java` o `src/test/kotlin`, espejo de `src/main/` | `<Clase>Test.java` |
| C# | Un proyecto aparte, `tests/<Proyecto>.Tests/` | `<Clase>Tests.cs` |
| PHP | `tests/`, separando `Unit/` y `Feature/` (Laravel) | `<Clase>Test.php` |
| Ruby | `spec/` (RSpec) o `test/` (Minitest) | `<modulo>_spec.rb` o `<modulo>_test.rb` |

**Tipos de prueba.** Si el proyecto tiene más de un tipo, se separan para poder ejecutarlos por separado:

| Tipo | Carpeta | Qué prueba |
|---|---|---|
| Unitarias | `tests/unit/` (o junto al código) | Una función o clase aislada, sin red ni base de datos. Rápidas |
| Integración | `tests/integration/` | Varias piezas juntas: base de datos, colas, otros servicios |
| De extremo a extremo | `tests/e2e/` | La aplicación completa, como la usaría una persona |
| Datos de prueba | `tests/fixtures/` | Archivos y datos que usan las pruebas |

**Reglas:**
- **Una prueba por comportamiento,** con un nombre que lo describa: `test_rechaza_correo_sin_arroba`, no `test_1`.
- **Las pruebas no dependen del orden ni de otras pruebas,** y dejan todo como estaba.
- **Sin red real ni servicios externos en las unitarias:** se simulan.
- **Un error corregido lleva una prueba que lo reproduce,** para que no vuelva.
- **El comando para ejecutarlas** está en el README y en `AGENTS.md`, y la CI lo ejecuta en cada solicitud de cambios.

## Perfiles

Se elige uno por proyecto, o uno por paquete en un monorepo. **Etapa 1** es la estructura inicial; se pasa a **etapa 2** solo cuando se cumple la condición, y esa reorganización se registra en un ADR.

| Perfil | Etapa 1 | Pasar a etapa 2 cuando | Etapa 2 | Regla de dependencias |
|---|---|---|---|---|
| API / backend | Una carpeta por recurso (`src/features/orders/`) con rutas, lógica y datos juntos; `src/shared/` solo para autenticación, configuración y errores | Más de 8 a 10 funcionalidades, reglas de negocio que cruzan varias, o hace falta probar la lógica sin el framework | Capas dentro de cada funcionalidad (entrada, casos de uso, datos) o arquitectura hexagonal si el dominio lo pide | Una funcionalidad no importa a otra; lo compartido pasa por `shared/` |
| Frontend | Una carpeta por funcionalidad o página (`src/features/checkout/`) con componentes, lógica y estado; `src/shared/ui/` solo para lo usado en dos o más | Un componente se repite en tres o más funcionalidades, aparece un sistema de diseño propio o el paquete final crece sin carga por partes | Paquete `ui/` o `design-system/` real; lógica separada de los componentes en funcionalidades complejas | Una funcionalidad no importa componentes internos de otra; solo lo publicado en `shared/ui/` |
| Fullstack | Una carpeta por funcionalidad que cruza interfaz, lógica y datos, respetando las rutas del framework | Frontend y backend se despliegan o escalan por separado, o los mantienen equipos distintos | Dos proyectos, o dos paquetes de un monorepo, con el mismo criterio | La interfaz no accede a la base de datos; pasa por la API de su funcionalidad |
| Monorepo | Un paquete por aplicación en `apps/` y lo compartido de verdad en `packages/`, con los workspaces del gestor (pnpm, npm, turbo, nx) | Dos aplicaciones duplican código, o un paquete compartido tiene consumidores con necesidades incompatibles | Paquetes compartidos con compilación y versión propias y un mapa de dependencias sin ciclos | Una aplicación no importa el código interno de otra; solo paquetes de `packages/` |
| Librería / SDK | `src/` con un único punto de entrada público; el resto, interno | Conviene importar módulos por separado o aparecen adaptadores por entorno | Rutas de exportación explícitas (`lib/core`, `lib/adapters/node`), cada una documentada | Solo el punto de entrada y las rutas declaradas son contrato público; romperlas es un cambio incompatible y exige ADR y versión mayor |
| Datos / ML | Una carpeta por etapa del proceso (`ingest/`, `features/`, `train/`, `evaluate/`, `serve/`); los notebooks en `notebooks/`, fuera del código productivo | Un notebook pasa a ser lógica de producción, o varios modelos comparten pasos | Los pasos compartidos, en una librería interna (`common/`) | `serve/` no depende de `notebooks/` |
| Móvil | Una carpeta por funcionalidad o pantalla, con la convención del framework | Una funcionalidad debe compilarse o probarse aislada, o aparece otro destino (tableta, reloj) | Módulos de compilación por funcionalidad; lo compartido en `core/` | Una pantalla no importa otra; la navegación y los datos compartidos pasan por `core/` |
| Infraestructura | Una carpeta por entorno (`envs/staging/`, `envs/prod/`) que usa módulos de `modules/` | Dos entornos divergen con código copiado, o aparece otra cuenta o proyecto en la nube | Módulos con versión propia, usados con parámetros distintos por entorno | Un entorno nunca usa el estado de otro; lo compartido vive en `modules/` |

## Cómo se elige el perfil

1. **Monorepo** si hay workspaces declarados (`pnpm-workspace.yaml`, `workspaces` en `package.json`, `nx.json`, `turbo.json`, `go.work`, varios `Cargo.toml` miembros). Cada paquete tiene luego su propio perfil.
2. **Infraestructura** si lo principal son archivos de Terraform, Pulumi, Helm o Kubernetes.
3. **Móvil** si hay Android (`build.gradle` con `com.android`), iOS (`*.xcodeproj`), React Native o Flutter.
4. **Datos / ML** si lo principal son notebooks o pipelines de entrenamiento.
5. **Fullstack** si un mismo framework sirve interfaz y API (Next.js, Nuxt, SvelteKit, Remix, Rails con vistas, Django con plantillas).
6. **Frontend** si solo hay interfaz.
7. **Librería / SDK** si el proyecto se publica para que otros lo importen y no tiene aplicación propia.
8. **API / backend** en el resto de casos.

Si quedan dos perfiles posibles, se elige el que tenga más código y se anota la duda en `AGENTS.md` para que el equipo la confirme.
