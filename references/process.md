# Proceso de desarrollo

El trabajo de desarrollo (especificar, planificar, construir, probar, depurar y revisar) lo guía [agent-skills](catalog.md#agent-skills). Este estándar no entra en cómo se hace: dice qué documentos del proyecto se mantienen al día en cada momento y qué herramienta del catálogo ayuda.

| Momento | Actualización | Herramienta |
|---|---|---|
| Se toma una decisión difícil de revertir (framework, base de datos, estructura, contrato público) | Un ADR en `docs/adr/` y su línea en el índice | — |
| Cambian los módulos o sus dependencias | `docs/architecture.md`, por el asistente | Archify, si el proyecto tiene módulos; en la CI, su análisis avisa de desvíos |
| Cambia la API | `docs/api/openapi.json`, regenerado en el mismo cambio; la CI comprueba que coincide | Spectral y oasdiff |
| Cambia cómo se instala, se usa o se prueba | `README.md`, si cambia cómo se instala o se usa, y el bloque de `AGENTS.md` | — |
| Aparece un problema, una idea o una herramienta que no se resuelve en este cambio | Se evalúa antes de descartarlo o aplazarlo y se cuenta en el cierre; el issue, solo si la persona lo pide y, si se decide resolverlo, una línea de `docs/roadmap.md` que lo enlaza | GitHub CLI |
| Un fallo no era obvio y puede repetirse | Una lección en `docs/lessons/` | — |
| Aparece un paso manual que alguien repetirá | Un runbook en `docs/runbooks/` | — |
| Aparece o cambia un término del negocio | `docs/glossary.md` | — |
| Cambian las entidades o sus relaciones | `docs/data-model.md` | — |
| Se prepara la solicitud de cambios | La descripción con la plantilla; el asunto del commit, que será la línea del CHANGELOG | GitHub CLI |
| Se publica una versión | CHANGELOG, versión, tag y publicación | release-please |
| Una dependencia tiene versión nueva | La solicitud que abre Dependabot | Dependabot |

## Autonomía

Se pregunta solo cuando hay una decisión que es de la persona. Esta tabla es el único sitio de la regla.

| Actuación | Casos |
|---|---|
| Hacer sin preguntar | Documentos que siguen al código, lecciones, preferencias del proyecto que la persona dice (se aprueban en el diálogo al escribirlas o, sin diálogo, con su sí) y los documentos que pide una base de datos, una API, un despliegue o un secreto nuevos |
| Hacer y decirlo en una línea | Poner al día la versión del estándar, solo sumando, en su propia rama |
| Preguntar | Borrar o mover contenido del equipo, tocar código fuera del pedido, instalar, permisos, secretos, ajustes de GitHub, relajar una regla, escribir en las instrucciones personales y publicar |

- **Push y merge** se confirman como dice [git.md](git.md#publicar).
- **Nunca se relaja** la confirmación del push y del merge, la protección de secretos, las pruebas ni lo que protege de lo que no se puede deshacer.
- **Lo que la tabla no nombra,** si se puede deshacer y no sale del equipo, se decide con un valor razonable y se dice.

## Metodología

Esta sección es la metodología completa del estándar. `AGENTS.md` y las guías solo apuntan a ella, para que cada idea tenga un único dueño. Cada idea fija una cosa y, cuando se puede comprobar, un filtro del plugin la hace cumplir.

| Idea | Fija | Dueño | Comprobación |
|---|---|---|---|
| ODD | Cuánta ceremonia exige cada cambio | Este estándar | Filtro de commit y auditoría |
| TDD | Qué se verifica | `test-driven-development`, de [agent-skills](catalog.md#agent-skills) | Filtro de commit y auditoría |
| GDD | Qué meta se persigue y cómo se comprueba | Este estándar | Auditoría |
| RDD | Que lo verificado se ejecutó con este código | Este estándar | Filtro de commit |

### ODD: ceremonia según el riesgo

*Organic Driven Development.* La ceremonia es proporcional al riesgo: un cambio de alto riesgo recibe todas las reglas; uno de bajo riesgo, solo las que protegen a la persona.

- **Dos niveles.** El **completo** es el de las reglas de `AGENTS.md`: rama propia desde la principal, prueba escrita antes y vista fallar, y solicitud con su plantilla. El **orgánico** es la excepción: un cambio cuyos archivos son todos documentos o textos no pide prueba nueva, pero sigue la regla de rama de [git.md](git.md#ramas).
- **La lista de alto riesgo es cerrada** y está en la guía de pruebas de cada proyecto ([testing.md](../assets/templates/docs/guidelines/testing.md#ceremonia-según-el-riesgo)). Lo que no figura es de bajo riesgo; ante la duda, el nivel es completo.
- **Nunca se relaja:** la aprobación de la persona para el push, la solicitud y el merge, la protección de secretos y la CI en verde. Tampoco se trabaja en la rama principal.
- **Con los modos de historial** de [git.md](git.md#historial): por cambio, cada propósito tiene su rama ([Ramas](git.md#ramas)) y lo pequeño se agrupa ([Agrupar lo pequeño](git.md#agrupar-lo-pequeño)), sea cual sea su nivel; por día, todo va en la rama del día y el nivel solo decide si hace falta la prueba.
- **Lo hace cumplir** el filtro de commit: ante un `feat` o un `fix` que cambia código sin ninguna prueba avisa al asistente sin bloquear; la prueba se añade antes de subir, o el cierre dice por qué no la lleva. Mira los archivos preparados, los que añade el mismo comando y, con `-a`, los modificados.

### TDD: qué se verifica

El ciclo de rojo, verde y refactor es de `test-driven-development`; el estándar no lo reescribe. Añade tres cosas:

- **Cuándo se exige,** según el nivel de ODD: en el completo la prueba va escrita antes; en el orgánico no hace falta.
- **Un `fix` con código lleva la prueba que reproduce el error,** en el mismo commit. Lo bloquea el filtro y lo mide la auditoría en los últimos 30 commits.
- **Los comandos de un plugin tienen su caso** en `tests/evals/`, para comprobar lo que hacen con un asistente de verdad. Cuándo se ejecutan lo dice [testing.md](../assets/templates/docs/guidelines/testing.md#evals).

### GDD: la meta antes del cambio

Un cambio nuevo declara su meta medible: qué número o qué comportamiento cambia y cómo se comprueba. Basta un campo, **Meta medible**, en el issue de mejora y una línea en el "Por qué" de la solicitud. No es una especificación y no la reemplaza: especificar es de agent-skills. Si la meta no se puede medir, se dice así y se anota qué se observará. Límite: una meta mal medida da falsa confianza y no sustituye la revisión.

### Evaluar antes de descartar

Ninguna idea, herramienta ni problema se descarta ni se aplaza sin evaluarlo antes. La evaluación tiene cinco puntos (alcance, esfuerzo, riesgo, encaje con el estándar y motivo) y una clasificación: regla del estándar, herramienta con dueño, hook o fuera ([quién manda en cada tema](catalog.md#quién-manda-en-cada-tema)). Su resultado es uno de tres:

- **Hacerlo ahora:** entra en el cambio actual.
- **Pendiente:** se cuenta en el cierre. Si la persona lo pide, se abre su issue con la etiqueta y el campo **Evaluación**; si se decide resolverlo, entra en `docs/roadmap.md` enlazando ese issue.
- **Fuera:** se cierra con el motivo y la fecha. Una herramienta va a [Revisadas y fuera](catalog.md#revisadas-y-fuera); una decisión de rumbo, a Descartado en `docs/roadmap.md`.

## Criterio antes que casos fijos

El estándar y el asistente desarrollan criterio: qué se busca, por qué y cómo decidir. Una regla que solo sirve para un escenario exacto falla en todos los demás.

- **Los ejemplos ilustran.** Las frases, tablas de casos y situaciones de una regla o de un pedido no son una lista cerrada ni se copian como casos. Ante dos soluciones, gana la que resuelve el caso general, en cualquier proyecto, lenguaje e idioma.
- **Lo que es del proyecto se lee del proyecto:** ramas, archivos, carpetas, herramientas, órdenes e idioma. No se dan por hechos; si no se pueden saber, se toma el valor que no pierde ni publica nada y se dice, y si no lo hay, se pregunta.
- **Lo que pide juicio va a una regla o a una skill,** no a una lista de palabras en un filtro. Un filtro que solo puede adivinar avisa y no bloquea.
- **Lo que protege se queda fijo:** bloqueos, secretos, pasos que requieren aprobación y lo que debe dar siempre el mismo resultado. Vive en un solo sitio, con su prueba y el motivo de que sea fijo, y no se copia en las skills.
- **Una lista fija es un suelo, no el límite.** Una orden, un lenguaje o una herramienta que no está en ella se trata con el mismo criterio: si se puede perder, publicar o desplegar algo, se pregunta antes.
- **Generalizar nunca relaja** un bloqueo ni un permiso: eso lo decide la persona.
- **Se comprueba con casos nuevos:** las pruebas y los evals usan situaciones que las reglas no nombran.

## Lectura

Lo que el asistente lee al empezar cuesta contexto, así que se lee lo mínimo y se sabe dónde está el resto.

- **El mapa de lectura:** `AGENTS.md` trae una tabla "Qué leer según la tarea": si vas a X, lee Y y nada más. `/aps:init` y `/aps:update` la generan con las guías que el proyecto tiene ([files.md](files.md)), y `/aps:audit` comprueba que sigue vigente: cada archivo que nombra existe y cada guía aparece en alguna fila.
- **Fuera del mapa, solo si hace falta:** lo que el mapa no nombra se abre solo si la tarea lo pide, sin anunciarlo; en Claude Code, `read.js` se lo recuerda al asistente sin bloquear.
- **Un índice de una línea por archivo** en `docs/guidelines/` y en `docs/lessons/`, con el patrón de la columna Aplica: se lee el índice y se abre solo el archivo que hace falta.
- **Escala con ODD:** un cambio orgánico lee su fila y el documento que cambia; uno de alto riesgo, además, la guía de pruebas y la de seguridad. Leer menos no cambia lo que se verifica: la prueba (TDD), la meta (GDD) y el recibo (RDD) se piden igual.
- **Topes de tamaño,** que `validate.js` comprueba en el proyecto de cada persona y los hooks al escribir: `AGENTS.md`, 8 KB, y cada guía de `docs/guidelines/`, 6 KB. Salen de las guías actuales (mediana de 1 KB, la mayor de un proyecto de 2,7 KB); lo largo se enlaza a su documento ([ADR 0013](../docs/adr/0013-lectura-minima-al-empezar.md)).
- **Quién manda:** en `AGENTS.md` y su estructura, este estándar; `context-engineering` de agent-skills queda como apoyo ([catálogo](catalog.md#quién-manda-en-cada-tema)).

## Aprendizaje

El proyecto aprende de sus errores: lo que costó tiempo una vez no debe costarlo dos.

```mermaid
flowchart LR
    E["Algo no obvio<br/>costó tiempo"] --> L["Lección en<br/>docs/lessons/"]
    L -->|vuelve a servir| C["Occurrences + 1"]
    C -->|3 apariciones<br/>independientes| R["Regla en una guía<br/>o en AGENTS.md"]
    R --> A["Lección Adopted,<br/>con enlace a la regla"]
    L -->|en varios proyectos| G["Instrucciones personales<br/>de la persona"]
```

- **Cuándo se registra una lección:** cuando un error no era obvio y puede repetirse, cuando la persona corrige al asistente en algo que debió saber, o cuando un incidente deja una enseñanza ([postmortems](documents.md#postmortems)).
- **Antes de empezar un cambio,** el asistente consulta `docs/lessons/`.
- **Cuando una lección vuelve a servir** en un caso independiente, se suma una aparición con su evidencia.
- **Con 3 apariciones,** el asistente propone convertirla en regla de la guía que corresponda (`docs/guidelines/`) o del bloque de `AGENTS.md`. La lección pasa a `Adopted` con el enlace a la regla. Siempre con la aprobación de la persona.
- **Si la misma lección aparece en varios proyectos,** se propone llevarla a las instrucciones personales (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`), también con aprobación.
- **Nada se aprende solo del chat:** lo que debe durar se escribe en el repositorio.

## Preferencias

Hay dos tipos, y cada uno tiene su sitio:

| Tipo | Dónde | Ejemplos |
|---|---|---|
| Del proyecto | `docs/preferences.md`, que comparte el equipo y que `AGENTS.md` manda leer | Los modos de ramas y de historial ([git.md](git.md#metodología)) |
| De la persona | Un apartado "Preferencias" en sus instrucciones personales: `~/.claude/CLAUDE.md` y `~/.codex/AGENTS.md`, con el mismo texto | Cómo le responde el asistente, cómo pide aprobación, su modo de historial para proyectos nuevos y qué cuenta usar |

- **Qué manda:** en lo que es del proyecto, `AGENTS.md`; en cómo trabaja cada persona, sus preferencias.
- **La skill las lee:** `/aps:init` y `/aps:update` buscan el apartado "Preferencias" de las instrucciones personales. Si trae un modo de historial, lo proponen para el proyecto en lugar de "por cambio".
- **Una preferencia nueva se anota:** si la persona expresa una ("quiero un commit por día", "responde con títulos de una palabra"), la del proyecto la anota el asistente sin preguntarlo antes en el chat (se aprueba en el diálogo al escribirla o, sin diálogo, con su sí); una personal, o una que relaje una regla, solo con su sí ([Autonomía](#autonomía)). Si un filtro abre un diálogo al escribirla, ese diálogo es la única pregunta.
- **Preferencias de respuesta:** un conjunto cerrado, para que un filtro pueda comprobarlo; nada de "lo que quiera la persona". `Detalle`: breve, normal o detallado (normal por defecto). `Idioma`: español o inglés (el de la persona por defecto). Lo personal va en el apartado "Preferencias" (`- Detalle: breve.`); en `docs/preferences.md` solo lo que el equipo decida compartir, y `validate.js` revisa sus valores.
- **Breve** es la primera línea con el estado y el resultado y solo los bloques que cambian lo que la persona hace (**Avisos**, **Riesgos**, **Pendiente** y **Siguiente**), con **Cambios** y **Pruebas** a una línea cada uno. **Detallado** añade el porqué de cada cambio y la evidencia de las pruebas. Con "breve" no hace falta instalar herramientas de respuestas cortas ([catálogo](catalog.md#revisadas-y-fuera)).
- **Breve nunca recorta** el plan de `init`, `update`, `fix` y `remove`, las advertencias de seguridad (secretos, borrados) ni las preguntas de aprobación: esos mensajes se escriben para quien no conoce el estándar ([Mensajes](rules.md#mensajes)). Los títulos estándar, la sola pregunta al final y el bloque **Siguiente** del resumen valen en los tres niveles.
- **Sin pregunta nueva:** si falta el apartado personal, el plan de `init` y `update` lo dice en **Avisos** y solo lo escribe con la aprobación del plan, como el resto.
- **Formato del apartado personal,** una preferencia por línea:

```markdown
## Preferencias

- Respuestas: títulos de una palabra, bloques cortos y, si hay una decisión, una sola pregunta al final.
- Aprobación: el commit local se hace sin preguntar; una confirmación para el push con su solicitud y otra para el merge.
- Historial por defecto: por cambio.
- Cuenta de GitHub: <cuenta>; no usar <otra cuenta>.
```

## Recibo de pruebas (RDD)

Verificar es de TDD; probar que se verificó es de RDD: un commit con código lleva el recibo de las pruebas ejecutadas con ese código. La regla y sus límites están en [rules.md](rules.md#recibo-de-pruebas). La auditoría no lo mide, porque el recibo vive en la carpeta temporal y no en el repositorio.

## Documentos bajo demanda

Al instalar se crea solo lo que el proyecto necesita hoy. **Actualizar** vuelve a mirar el proyecto entero y añade lo que ahora le corresponde, sin tocar lo que ya existe. Cuando un cambio trae alguna de estas novedades, el asistente crea los documentos en el mismo cambio, según [sync.md](sync.md); los flujos, los ajustes y las herramientas se preguntan ([Autonomía](#autonomía)). La auditoría avisa si se olvidó:

| Momento | Documento |
|---|---|
| Primer despliegue | `docs/runbooks/deploy.md` |
| Primera base de datos o migración | `docs/data-model.md` y `docs/runbooks/restore-backup.md` |
| Primera API | `docs/api/openapi.json` y `docs/guidelines/api.md` |
| Primera interfaz | `docs/guidelines/frontend.md` y `design.md` |
| Primer secreto o token | `docs/runbooks/rotate-secrets.md` |
| Paso a producción | `docs/runbooks/incident-response.md`, `docs/postmortems/` y `docs/guidelines/observability.md` |
| Primera especificación con agent-skills | `docs/specs/` |
| El proyecto sube a GitHub | Plantillas de `.github/`, flujos de CI, release-please, Dependabot, ajustes y etiquetas |
| El proyecto se hace público o entra un equipo | `docs/roadmap.md`; si es público, `CONTRIBUTING.md`, `SECURITY.md` y `CODE_OF_CONDUCT.md` en `.github/` |
| Primer incidente | Un postmortem en `docs/postmortems/` |

## Sin GitHub

Las automatizaciones del estándar usan GitHub Actions. En GitLab, Bitbucket u otro servidor, cada una tiene su equivalente manual o en su propia CI:

| GitHub | Alternativa |
|---|---|
| `ci.yml` ejecuta las pruebas con cobertura | El mismo comando en la CI del servidor (`.gitlab-ci.yml`, `bitbucket-pipelines.yml`) |
| `openapi.yml` regenera el contrato y falla si no coincide con el subido | El asistente lo regenera en el mismo cambio que modifica la API; Spectral y oasdiff se ejecutan en la CI del servidor con los mismos comandos |
| `architecture.yml` revisa desvíos de arquitectura | El mismo comando de Archify en la CI del servidor |
| release-please escribe el CHANGELOG y publica | CHANGELOG a mano con Keep a Changelog, tag anotado `vX.Y.Z` y notas copiadas del CHANGELOG |
| Dependabot actualiza dependencias | Renovate, si el servidor lo admite, o revisión manual una vez al mes |
| Plantilla `.github/pull_request_template.md` | La plantilla del servidor (`.gitlab/merge_request_templates/Default.md`) con el mismo contenido |

## Reglas

- **Los documentos se actualizan en el mismo cambio** que los vuelve incorrectos ([documents.md](documents.md)).
- **En nombres, documentos y estructura manda este estándar** sobre cualquier skill ([catalog.md](catalog.md#quién-manda-en-cada-tema)).
- **Qué se pregunta** lo dice [Autonomía](#autonomía). El commit local no se pregunta.
