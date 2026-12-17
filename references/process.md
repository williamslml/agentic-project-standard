# Proceso de desarrollo

El trabajo de desarrollo (especificar, planificar, construir, probar, depurar y revisar) lo guía [agent-skills](catalog.md#agent-skills). Este estándar no entra en cómo se hace: dice qué documentos del proyecto se mantienen al día en cada momento y qué herramienta del catálogo ayuda.

| Momento | Actualización | Herramienta |
|---|---|---|
| Se toma una decisión difícil de revertir (framework, base de datos, estructura, contrato público) | Un ADR en `docs/adr/` y su línea en el índice | — |
| Cambian los módulos o sus dependencias | `docs/architecture.md`, por el asistente | Archify, si el proyecto tiene módulos; en la CI, su análisis avisa de desvíos |
| Cambia la API | `docs/api/openapi.json`, regenerado en el mismo cambio; la CI comprueba que coincide | Spectral y oasdiff |
| Cambia cómo se instala, se usa o se prueba | `README.md` y el bloque de `AGENTS.md` | — |
| Aparece un problema que no se resuelve en este cambio | Un issue con su etiqueta; si se decide resolverlo, una línea en `docs/roadmap.md` que enlaza el issue | GitHub CLI |
| Un fallo no era obvio y puede repetirse | Una lección en `docs/lessons/` | — |
| Aparece un paso manual que alguien repetirá | Un runbook en `docs/runbooks/` | — |
| Se prepara la solicitud de cambios | La descripción con la plantilla; el asunto del commit, que será la línea del CHANGELOG | GitHub CLI |
| Se publica una versión | CHANGELOG, versión, tag y publicación | release-please |
| Una dependencia tiene versión nueva | La solicitud que abre Dependabot | Dependabot |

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
- **Una preferencia nueva se anota:** si la persona expresa una ("quiero un commit por día", "responde con títulos de una palabra"), el asistente propone anotarla donde corresponde, del proyecto o personal, y nunca la escribe sin su aprobación.
- **Preferencias de respuesta:** un conjunto cerrado, para que un filtro pueda comprobarlo; nada de "lo que quiera la persona". `Detalle`: breve, normal o detallado (normal por defecto). `Idioma`: español o inglés (el de la persona por defecto). Lo personal va en el apartado "Preferencias" (`- Detalle: breve.`); en `docs/preferences.md` solo lo que el equipo decida compartir, y `validate.js` revisa sus valores.
- **Breve** es la primera línea con el resultado y solo los bloques que cambian lo que la persona hace (**Avisos**, **Riesgos**, **Pendiente** y **Siguiente**), con **Cambios** y **Pruebas** a una línea cada uno. **Detallado** añade el porqué de cada cambio y la evidencia de las pruebas. Con "breve" no hace falta instalar herramientas de respuestas cortas ([catálogo](catalog.md#revisadas-y-fuera)).
- **Breve nunca recorta** el plan de `init`, `update` y `remove`, las advertencias de seguridad (secretos, borrados) ni las preguntas de aprobación: esos mensajes se escriben para quien no conoce el estándar ([Mensajes](rules.md#mensajes)). Los títulos estándar, la sola pregunta al final y el bloque **Siguiente** del resumen valen en los tres niveles, y el filtro de formato los comprueba igual.
- **Sin pregunta nueva:** si falta el apartado personal, el plan de `init` y `update` lo dice en **Avisos** y solo lo escribe con la aprobación del plan, como el resto.
- **Formato del apartado personal,** una preferencia por línea:

```markdown
## Preferencias

- Respuestas: títulos de una palabra, bloques cortos y una sola pregunta al final.
- Aprobación: una sola pregunta para el commit, el push y la solicitud de cambios; el merge, aparte.
- Historial por defecto: por cambio.
- Cuenta de GitHub: <cuenta>; no usar <otra cuenta>.
```

## Documentos bajo demanda

Al instalar se crea solo lo que el proyecto necesita hoy. **Actualizar** vuelve a mirar el proyecto entero y añade lo que ahora le corresponde, sin tocar lo que ya existe. El asistente propone actualizar cuando un cambio trae alguna de estas novedades, y la auditoría avisa si se olvidó:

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
- **El asistente no sube nada sin aprobación:** commit, push, solicitud y merge, como dice [git.md](git.md#merge).
