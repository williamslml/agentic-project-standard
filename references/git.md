# Git: nombres y redacción

Este estándar define cómo se trabaja con las ramas y cómo se nombran y se redactan los commits, las solicitudes de cambios y las versiones. Los filtros del plugin aplican estas reglas en los proyectos con el estándar ([rules.md](rules.md#flujo)). Si el repositorio ya tiene su propia convención, manda la suya.

## Metodología

Desarrollo troncal (*trunk-based*): una sola rama principal, siempre lista para publicar, y ramas cortas que vuelven a ella con squash.

- **La rama principal** está protegida y pide la CI en verde. Nunca se trabaja directamente en ella.
- **Las ramas** duran horas o pocos días; cuántas se abren depende del modo de [Historial](#historial).
- **El trabajo a medias** que tenga que entrar antes de terminarse va detrás de un interruptor (*feature flag*), no en una rama larga.
- **Las versiones** se publican desde la rama principal, con una etiqueta `vX.Y.Z` ([Versiones y publicaciones](#versiones-y-publicaciones)).
- **Sin `develop` ni `hotfix/*`:** GitFlow duplica el trabajo de release-please y del squash, y añade merges y conflictos entre ramas largas.

La persona elige el modo de ramas, que queda en `docs/preferences.md` (`Ramas: troncal` o `Ramas: con versiones`). Si no dice nada, troncal.

| Modo | Ramas | Cuándo |
|---|---|---|
| Troncal | La principal y ramas cortas | Una sola versión publicada: casi siempre |
| Con versiones | Además, una rama `release/X.Y` por versión que se mantiene | Hay que corregir versiones antiguas que alguien usa, como una librería con usuarios en la 1.x y en la 2.x |

- **Una rama `release/X.Y`** sale de la etiqueta `vX.Y.0` y solo recibe arreglos (`fix`). El arreglo se hace primero en la rama principal y se copia con `git cherry-pick`. Nunca se fusiona con la principal.
- **Sus versiones** (`vX.Y.Z`) se publican desde esa rama, con release-please configurado para ella o con [release.md](../assets/templates/docs/runbooks/release.md).

## Ramas

Formato: `<tipo>/<efecto-en-pocas-palabras>`, con un número de ticket al final solo si el equipo lo usa (`fix/total-negativo-142`).

- **El tipo es el mismo que el de los commits:** `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`, `build`.
- **La descripción dice el efecto**, de 2 a 5 palabras: qué notará alguien cuando esté hecho.
- **Minúsculas, números y guiones**, sin espacios, tildes, `ñ` ni símbolos. Menos de 50 caracteres.
- **Sin nombres de personas, fechas ni palabras vacías** (`tmp`, `final`, `nuevo`, `cambios`, `wip`).
- **Antes de tocar ningún archivo:** todo cambio empieza en su rama, creada desde la rama principal actualizada. Nunca se trabaja directamente en la rama principal. Si el asistente está en ella cuando le piden un cambio, propone el nombre de la rama y la crea antes de editar.
- **Cortas:** salen de la rama principal y se borran después del merge.
- **Ramas según el historial:** cuántas ramas se abren depende del modo de [Historial](#historial) del proyecto.

| Mal | Bien |
|---|---|
| `feature/validacion` | `feat/rechazar-correos-invalidos` |
| `rama-ana-2` | `fix/registro-duplicado` |
| `feat/Arreglos_Varios` | `fix/totales-mal-redondeados` |

## Historial

La persona elige cómo quiere el historial de la rama principal, y queda anotado en `docs/preferences.md` (`Historial: por cambio` o `Historial: por día`). Si no dice nada, por cambio.

| Modo | Ramas | Principal |
|---|---|---|
| Por cambio | Una rama por cambio grande; los pequeños van en la rama abierta, cada uno en su commit | Un commit por solicitud de cambios, con squash: queda el rastro de cada cambio grande |
| Por día | Una rama por día (`chore/dia-AAAA-MM-DD`), con un commit por cambio | Al final del día, una sola solicitud con squash: un commit por día |

- **En los dos modos,** el detalle de cada commit se conserva en su solicitud de cambios, y la rama principal no se reescribe.
- **Cambiar de modo** es cambiar esa línea de `docs/preferences.md`; se aplica desde el siguiente cambio.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `<tipo>(<ámbito>): <asunto>`.

- **El tipo y el ámbito van en inglés**, porque las herramientas de versiones los leen. El asunto y el cuerpo van en el idioma del equipo.
- **El asunto dice el efecto, no la implementación.** Imperativo o infinitivo, según el historial; sin punto final; menos de 72 caracteres.
  - Mal: `feat(registro): validar formato antes de guardar`
  - Bien: `feat(registro): rechazar correos con formato inválido`
- **Un cambio no trivial lleva cuerpo**: qué pasaba antes y a quién afectaba, qué cambia visto desde quien usa el sistema, lo que no cambia si alguien podría suponerlo, y cómo comprobarlo. En un `fix`, "Cómo probarlo" nombra la prueba que reproduce el error. Una errata o un renombre solo necesitan el asunto.
- **Un cambio incompatible** lleva `!` tras el tipo (`feat(api)!:`) y un pie `BREAKING CHANGE:` que diga qué deja de funcionar y cómo adaptarse.
- **Un commit, una unidad lógica.** Se añaden rutas concretas, nunca `git add .` a ciegas. Ningún secreto entra ([structure.md](structure.md#configuración-y-secretos)).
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
- **Descripción** con la plantilla del proyecto, [`pull_request_template.md`](../assets/templates/.github/pull_request_template.md): por qué, qué cambia, qué no cambia, cómo probarlo y riesgos.

- **El asistente espera la CI y avisa.** Después de abrir la solicitud espera el resultado él (`gh pr checks <número> --watch`, en segundo plano si el asistente puede, o lo que ofrezca la app). Si pasa, avisa a la persona y pregunta por el merge; si falla, dice qué falló y propone el arreglo. Nunca le pide que vuelva en un rato ni que mire la CI.
- **Antes del merge:** la CI en verde y una revisión. Con equipo, de otra persona, y la rama protegida pide una aprobación; en solitario, de otra sesión del asistente, y la rama protegida pide cero, porque nadie puede aprobar sus propios cambios.

## Merge

- **Solo con la aprobación de la persona.** El asistente hace los cambios en local y los muestra; el commit, el push, la solicitud de cambios y el merge los hace cuando la persona lo pide para ese cambio. Pedir un cambio no autoriza a subirlo.
- **La confirma en un diálogo, solo lo que sale del equipo.** El commit no abre diálogo, salvo que no se distinga con certeza su mensaje del resto de la orden. `git push` abre uno y el merge, otro, que dicen qué se aprueba y qué incluyen. El filtro no interpreta frases. En Codex preguntan las reglas de `.codex/rules/git.rules` por el push, la solicitud y el merge; solo reconocen órdenes simples (`git push …`, sin redirecciones ni variables) y solo se cargan en un proyecto de confianza, al abrir la sesión.
- **La solicitud no pregunta otra vez** si en el mismo turno se aprobó el push, terminó y la rama remota quedó en el mismo `HEAD`. Para eso el asistente sube con `git push` tal cual (sin `cd`, `git -C` ni cambiar de rama en la orden) y abre la solicitud sin esperar otro mensaje, con `gh pr create` solo. Si no, pregunta.
- **Una pregunta para subir.** Al terminar, el asistente propone en una sola pregunta el commit, el push y la solicitud de cambios, nombrando cada uno (`¿Hago el commit, subo la rama y abro la solicitud?`). La aprobación vale solo para las acciones nombradas y para ese cambio. El merge se pregunta aparte, cuando la CI pasa.
- **Siempre squash:** cada solicitud es una funcionalidad o un arreglo completo y deja un solo commit en la rama principal.
- **El mensaje del squash sigue el formato de commit**, no la lista automática de la plataforma.
- **Sin el número de la solicitud en el asunto.** GitHub añade `(#42)` al final por defecto; se quita escribiendo el asunto al fusionar (`gh pr merge <número> --squash --subject "<asunto>"`, o editándolo en la web antes de confirmar). La solicitud sigue enlazada desde el commit en GitHub.
- **Nunca el texto por defecto** (`Merge branch 'feat/…'`) en la rama principal.
- **La rama se borra** después del merge.
- **No se reescribe la historia publicada** de la rama principal, salvo que la persona lo pida de forma explícita. Entonces el asistente avisa de lo que implica (etiquetas, versiones, protección de la rama), lo hace y lo deja escrito en un ADR.

## Versiones y publicaciones

- **[SemVer](https://semver.org/lang/es/):** `MAJOR` si algo deja de ser compatible, `MINOR` si se añade algo compatible, `PATCH` si solo se corrige.
- **En GitHub, [release-please](catalog.md#release-please) hace la publicación:** al fusionar su solicitud de cambios crea el tag `vX.Y.Z`, la publicación con ese título y sus notas desde el CHANGELOG. La versión sale de los commits: `fix` sube `PATCH`, `feat` sube `MINOR` y `!` sube `MAJOR`. GitHub no ejecuta la CI en las solicitudes que abre el token de Actions, así que la de release-please queda sin comprobaciones. Antes de preguntar por su merge, el asistente la prepara: la cierra y la reabre (`gh pr close <número>` y `gh pr reopen <número>`), lo que lanza la CI con la cuenta de la persona, la pone al día con la rama principal si hace falta y espera el resultado. Preparar no publica nada; el merge se pregunta aparte. Nunca se fusiona saltándose la protección de la rama.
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

Lo que este documento pide se aplica en la configuración para que se cumpla solo: merge solo con squash, rama protegida, protección contra la subida de secretos, acciones que crean solicitudes y reporte privado de vulnerabilidades. Los comandos de cada ajuste están en [tools.md](tools.md#instalación).

## Seguridad

- **Nunca credenciales en la dirección del remoto** (`https://usuario:token@…`). Se usa el gestor de credenciales o SSH.
- **`.env` y archivos con secretos:** como dice [structure.md](structure.md#configuración-y-secretos).
