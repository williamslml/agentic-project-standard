# Git: nombres y redacción

Este estándar define cómo se nombran y se redactan las ramas, los commits, las solicitudes de cambios y las versiones. No instala hooks ni bloquea nada. Si el repositorio ya tiene su propia convención, manda la suya.

## Ramas

Formato: `<tipo>/<efecto-en-pocas-palabras>`, con un número de ticket al final solo si el equipo lo usa (`fix/total-negativo-142`).

- **El tipo es el mismo que el de los commits:** `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`, `build`.
- **La descripción dice el efecto**, de 2 a 5 palabras: qué notará alguien cuando esté hecho.
- **Minúsculas, números y guiones**, sin espacios, tildes, `ñ` ni símbolos. Menos de 50 caracteres.
- **Sin nombres de personas, fechas ni palabras vacías** (`tmp`, `final`, `nuevo`, `cambios`, `wip`).
- **Antes de tocar ningún archivo:** todo cambio empieza en su rama, creada desde la rama principal actualizada. Nunca se trabaja directamente en la rama principal. Si el asistente está en ella cuando le piden un cambio, propone el nombre de la rama y la crea antes de editar.
- **Cortas:** salen de la rama principal y se borran después del merge.

| Mal | Bien |
|---|---|
| `feature/validacion` | `feat/rechazar-correos-invalidos` |
| `rama-ana-2` | `fix/registro-duplicado` |
| `feat/Arreglos_Varios` | `fix/totales-mal-redondeados` |

## Commits

[Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `<tipo>(<ámbito>): <asunto>`.

- **El tipo y el ámbito van en inglés**, porque las herramientas de versiones los leen. El asunto y el cuerpo van en el idioma del equipo.
- **El asunto dice el efecto, no la implementación.** Imperativo o infinitivo, según el historial; sin punto final; menos de 72 caracteres.
  - Mal: `feat(registro): validar formato antes de guardar`
  - Bien: `feat(registro): rechazar correos con formato inválido`
- **Un cambio no trivial lleva cuerpo**: qué pasaba antes y a quién afectaba, qué cambia visto desde quien usa el sistema, lo que no cambia si alguien podría suponerlo, y cómo comprobarlo. En un `fix`, "Cómo probarlo" nombra la prueba que reproduce el error. Una errata o un renombre solo necesitan el asunto.
- **Un cambio incompatible** lleva `!` tras el tipo (`feat(api)!:`) y un pie `BREAKING CHANGE:` que diga qué deja de funcionar y cómo adaptarse.
- **Un commit, una unidad lógica.** Se añaden rutas concretas, nunca `git add .` a ciegas. Ningún secreto entra, tampoco "de prueba".
- **Sin firmas de asistentes de IA** (`Co-Authored-By` de un modelo, "Generated with…"). Si el asistente añade una, se quita antes del commit o de abrir la solicitud de cambios. La autoría es de quien hace el commit.

```text
feat(registro): rechazar correos con formato inválido

Hasta ahora el registro aceptaba cualquier texto como correo
("ana@", "ana.com") y esas personas nunca recibían la confirmación.

Qué cambia:
- El formulario rechaza un correo mal formado y lo explica.
- Las cuentas que ya existen no se ven afectadas.

Cómo probarlo:
- Registrarse con "ana@": aparece el mensaje de error.
- npm test
```

## Solicitudes de cambios

- **Título:** el asunto del commit principal, con el mismo formato.
- **Completas:** una funcionalidad o un arreglo entero, con su código, sus pruebas y sus documentos. Dentro de la rama van los commits que hagan falta; no se abre una solicitud por cada paso, porque al fusionar con squash cada solicitud deja un commit en la rama principal y el historial debe leerse como una lista de cosas terminadas.
- **Revisables de una vez:** si la descripción necesita "y además" para algo que no tiene relación, son dos.
- **Descripción** con la plantilla del proyecto (`.github/pull_request_template.md`):

```markdown
## Por qué
El problema y a quién afecta, sin jerga.

## Qué cambia
- Efecto visible, contado desde quien usa el sistema.

## Qué no cambia
- Lo que alguien podría suponer que sí cambia.

## Cómo probarlo
1. Comando real del proyecto.
2. Pasos manuales con el resultado esperado.

## Riesgos
Bajo, medio o alto, y por qué. Qué vigilar después del merge.
```

- **Antes del merge:** la CI en verde y al menos una revisión de otra persona, o de otra sesión del asistente si se trabaja en solitario.

## Merge

- **Solo con la aprobación de la persona.** El asistente hace los cambios en local y los muestra; el commit, el push, la solicitud de cambios y el merge los hace cuando la persona lo pide para ese cambio. Pedir un cambio no autoriza a subirlo.
- **Una pregunta para subir.** Al terminar, el asistente propone en una sola pregunta el commit, el push y la solicitud de cambios, nombrando cada uno (`¿Hago el commit, subo la rama y abro la solicitud?`). La aprobación vale solo para las acciones nombradas y para ese cambio. El merge se pregunta aparte, cuando la CI pasa.
- **Siempre squash:** cada solicitud es una funcionalidad o un arreglo completo y deja un solo commit en la rama principal.
- **El mensaje del squash sigue el formato de commit**, no la lista automática de la plataforma.
- **Sin el número de la solicitud en el asunto.** GitHub añade `(#42)` al final por defecto; se quita escribiendo el asunto al fusionar (`gh pr merge <número> --squash --subject "<asunto>"`, o editándolo en la web antes de confirmar). La solicitud sigue enlazada desde el commit en GitHub.
- **Nunca el texto por defecto** (`Merge branch 'feat/…'`) en la rama principal.
- **La rama se borra** después del merge.
- **No se reescribe la historia publicada** de la rama principal.

## Versiones y publicaciones

- **[SemVer](https://semver.org/lang/es/):** `MAJOR` si algo deja de ser compatible, `MINOR` si se añade algo compatible, `PATCH` si solo se corrige.
- **En GitHub, [release-please](catalog.md#release-please) hace la publicación:** al fusionar su solicitud de cambios crea el tag `vX.Y.Z`, la publicación con ese título y sus notas desde el CHANGELOG. La versión sale de los commits: `fix` sube `PATCH`, `feat` sube `MINOR` y `!` sube `MAJOR`. GitHub no ejecuta la CI en las solicitudes que abre el token de Actions, así que la de release-please queda sin comprobaciones: quien mantiene el proyecto la cierra y la reabre (`gh pr close <número>` y `gh pr reopen <número>`), lo que lanza la CI con su cuenta, y la pone al día con la rama principal si hace falta. Nunca se fusiona saltándose la protección de la rama.
- **Fuera de GitHub:** tag anotado `vX.Y.Z` (`git tag -a`) y notas copiadas de la sección de esa versión del CHANGELOG.
- **Antes de `1.0.0`**, cualquier versión puede romper la compatibilidad y se dice en las notas.
- **Se publica cuando hay algo que entregar,** no en cada fusión. La solicitud de versión de release-please se deja abierta acumulando cambios y se fusiona cuando el conjunto aporta algo a quien usa el proyecto: una funcionalidad terminada, un arreglo que alguien espera o el fin de una etapa. Nunca a mitad de un trabajo.
- **Lo decide la persona.** El asistente propone publicar y dice qué entraría; no fusiona la solicitud de versión por su cuenta.
- **Mientras el proyecto se construye y nadie lo usa, no se publica.** La primera versión, `0.1.0`, sale cuando ya se puede usar; `1.0.0`, cuando es estable y alguien depende de él.

## Etiquetas de issues

Las de GitHub por defecto, en inglés porque son estándar y las herramientas las reconocen:

| Etiqueta | Propósito |
|---|---|
| `bug` | Algo no funciona |
| `enhancement` | Una mejora o algo nuevo |
| `documentation` | Solo documentación |
| `good first issue` | Buena para alguien que empieza en el proyecto |
| `help wanted` | Se busca quien lo haga |
| `question` | Una duda, no un cambio |
| `dependencies` | Actualizaciones de dependencias (la usa Dependabot) |

Si hacen falta más, siguen el mismo estilo: en inglés, en minúsculas y cortas.

## Ajustes del repositorio en GitHub

Lo que este documento pide, aplicado en la configuración para que se cumpla solo:

- **Solo merge con squash** y **borrar la rama al fusionar.**
- **Rama principal protegida:** solicitud de cambios obligatoria y la CI en verde antes de fusionar.
- **Protección contra la subida de secretos** (*push protection*), gratuita en repositorios públicos.
- **Las acciones pueden crear solicitudes de cambios,** para que release-please funcione.
- **Reporte privado de vulnerabilidades activado,** para que funcione el botón que cita `SECURITY.md`.

## Seguridad

- **Nunca credenciales en la dirección del remoto** (`https://usuario:token@…`). Se usa el gestor de credenciales o SSH.
- **`.env` y archivos con secretos**, en `.gitignore` desde el primer commit. Un secreto que llegó a un commit se da por expuesto y se cambia.
