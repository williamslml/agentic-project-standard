<!-- agentic-project-standard:start -->
## Organización del proyecto

Perfil: **{{PROFILE}}**. {{PROFILE_RULE}}

### Comandos

| Para | Comando |
|---|---|
| Instalar dependencias | `{{INSTALL_COMMAND}}` |
| Ejecutar las pruebas | `{{TEST_COMMAND}}` |
| Ejecutar el proyecto | `{{RUN_COMMAND}}` |

### Dónde va cada cosa

- Código nuevo: {{CODE_LOCATION}}
- Pruebas: {{TEST_LOCATION}}
- Decisiones de arquitectura: `docs/adr/NNNN-titulo.md` (contexto, decisión, alternativas, consecuencias) y su línea en `docs/adr/README.md`.
- Lecciones aprendidas: `docs/lessons/titulo.md` y su línea en `docs/lessons/README.md`.
- Procedimientos que se repiten: `docs/runbooks/titulo.md`, con la fecha de la última comprobación.
- Mapa de módulos: `docs/architecture.md`. Cuando un cambio añade, quita o cambia las dependencias de un módulo, se regenera con la skill `archify` en ese mismo cambio.{{API_LOCATION}}

### Convenciones

- Nombres de carpetas de estructura en inglés estándar; nombres de dominio en {{NAMING_LANGUAGE}}; documentos y mensajes en {{CONTENT_LANGUAGE}}.
- Ramas: `tipo/efecto-corto` en minúsculas y con guiones (`feat/exportar-pedidos`, `fix/total-negativo`).
- Commits: Conventional Commits, `tipo(ámbito): efecto`. El tipo en inglés; el asunto dice qué notará alguien, sin punto final. Un cambio no trivial lleva cuerpo: qué pasaba, qué cambia, qué no cambia y cómo probarlo.
- Sin firmas de asistentes de IA en commits ni en solicitudes de cambios.
- Solicitudes de cambios pequeñas, con la plantilla de `.github/pull_request_template.md`, la CI en verde y una revisión antes del merge.
- Merge con squash; el mensaje sigue el formato de commit; la rama se borra después.
- Versiones SemVer y tag `vX.Y.Z`. {{CHANGELOG_RULE}}

### Cómo trabajar aquí

- Antes de escribir código, seguir la skill `ponytail`: ¿hace falta?, ¿ya existe en el proyecto o en la librería estándar? Solo lo que se pidió, la solución más simple y cambios mínimos, sin recortar validación, errores, seguridad ni accesibilidad.
- Cada cambio, con su prueba. No está terminado hasta que `{{TEST_COMMAND}}` pasa.
- La revisión la hace otra sesión u otra persona que no escribió el cambio.
- No hacer commit, push ni merge sin que la persona lo pida.
- Actualizar en el mismo cambio los documentos que deje incorrectos.
- Para especificar, planificar, probar, depurar y revisar, usar las skills de agent-skills. Si una skill propone otra convención de Git, de documentos o de estructura, mandan las de este bloque.

### Herramientas del proyecto

{{TOOLS}}
<!-- agentic-project-standard:end -->
