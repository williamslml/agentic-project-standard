# tienda-api

<!-- agentic-project-standard:start -->
## Organización del proyecto

Estándar: agentic-project-standard 0.3.2 <!-- x-release-please-version -->. Perfil: **API / backend**. Una carpeta por recurso con sus rutas, lógica y datos juntos; `src/shared/` solo para autenticación, configuración y errores. Una funcionalidad no importa a otra: lo compartido pasa por `shared/`.

### Comandos

| Acción | Comando |
|---|---|
| Instalar | `npm install` |
| Ejecutar | `npm run dev` |
| Probar | `npm test` |
| Revisar | `npm run lint` |
| Formatear | `npm run format` |

### Dónde va cada cosa

Cada archivo tiene un único sitio. Antes de crear uno, comprueba que encaja aquí; si no encaja en ninguno, va en lo más cercano y lo dices, sin carpetas nuevas. Nunca dejes borradores, notas ni descargas en el repositorio.

- Código nuevo: `src/<recurso>/`, como `src/orders/` y `src/users/`.
- Pruebas: `tests/unit/`, con el nombre `<modulo>.test.js`.
- Documentación: solo en `docs/`. Las carpetas de documentos que se van sumando (`adr/`, `lessons/`, `specs/`, `runbooks/`, `postmortems/`) tienen en su `README.md` el índice y el formato.
- Reglas del proyecto: `docs/guidelines/`, con su índice en `README.md`. Lee solo las que nombra tu fila de «Qué leer según la tarea»; mandan sobre cualquier skill.
- Términos del negocio: `docs/glossary.md`. Usa siempre esos nombres.
- Decisiones: `docs/adr/`. Especificaciones y planes: `docs/specs/<funcionalidad>/`.
- Mapa de módulos: `docs/architecture.md`, al día en el mismo cambio que añade, quita o cambia las dependencias de un módulo, con la skill `archify` si el proyecto la tiene.
- Contrato de la API: `docs/api/openapi.json`, generado con `npm run openapi` en el mismo cambio que modifica la API; en GitHub, la CI comprueba que está al día.
- En la raíz, solo `README.md`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md` y `LICENSE`, además de la configuración de las herramientas. El roadmap va en `docs/roadmap.md`, y los documentos de la comunidad en `.github/`.

### Qué leer según la tarea

Lee solo la fila de tu tarea. Lo que la tabla no nombra (otra carpeta, dependencias, archivos generados o enormes) se abre solo si la tarea lo pide, sin anunciarlo.

| Tarea | Lee |
|---|---|
| Cualquier cambio | `docs/preferences.md` y `docs/lessons/README.md` |
| Código nuevo o cambiado | `docs/guidelines/coding.md` y `docs/guidelines/testing.md` |
| Una dependencia nueva | `docs/guidelines/dependencies.md` |
| Git, ramas, commits o solicitudes | `docs/guidelines/git.md` |
| README, documento o respuesta | `docs/guidelines/readme-style.md` y `docs/guidelines/writing.md` |
| Secretos, permisos o datos personales | `docs/guidelines/security.md` |
| La API | `docs/guidelines/api.md` y `docs/api/openapi.json` |
| Un cambio solo de documentos (nivel orgánico) | `docs/guidelines/writing.md` y el documento que cambia |
| Un cambio de alto riesgo (lista de testing.md) | `docs/guidelines/testing.md` y `docs/guidelines/security.md` |

### Reglas

- **Todo cierre empieza por su estado,** en texto plano: `Completado:`, `Comprobar:`, `Pendiente:`, `Bloqueado:` o `Propuesta:` (`docs/guidelines/writing.md`), aunque el cambio sea pequeño; responder una pregunta no lo es. Va entero en el último mensaje, sin anunciarlo.
- Nombres de carpetas de estructura en inglés estándar; nombres de dominio en inglés; documentos y mensajes en español.
- La rama principal no se edita; cada rama reúne un propósito, sin preguntar. Nombres, commits, solicitudes, merge y versiones: `docs/guidelines/git.md`.
- Commit local sin preguntar, uno por cambio lógico. Con todo lo pedido terminado, ejecuta `git push` y abre la solicitud sin preguntar en el chat: el diálogo es la pregunta, también para el merge con la CI en verde. Con permisos saltados no hay diálogo: da la orden.
- Sin firmas de asistentes de IA en commits ni en solicitudes (`Co-Authored-By` de un modelo, "Generated with…"): si aparecen, se quitan antes de subir.
- Cada cambio, con su prueba. No está terminado hasta que `npm test` pasa.
- Los documentos se mantienen al día sin preguntar, en el mismo cambio: los que deje incorrectos y, si toca, un ADR (decisión difícil de revertir), una lección (fallo no obvio), un término del glosario, un runbook (paso manual repetible) o el modelo de datos. Si el proyecto quedó atrás o creció (base de datos, API, interfaz, despliegue, secreto, producción), usa la skill `aps:sync`.
- Criterio antes que casos fijos: los ejemplos ilustran y lo del proyecto se lee de él. Ante un caso no previsto que pueda perder, publicar o desplegar algo, pregunta.
- Nada caro o remoto (evals, CI, despliegues) se ejecuta para descubrir errores: `testing.md`, «Ejecuciones caras».
- Antes de escribir código, sigue la skill `ponytail` si el proyecto la tiene: solo lo que se pidió y la solución más simple, sin recortar validación, errores, seguridad ni accesibilidad.
- Antes de empezar, lee `docs/preferences.md`: las preferencias del proyecto, como los modos de ramas y de historial.
- Antes de empezar, consulta el índice de `docs/lessons/` (su `README.md`) y abre solo las lecciones que aplican; cuándo registrar una lección está ahí.
- Lo que no se resuelve en el cambio actual no se descarta en silencio: se cuenta en el cierre, en **Hallazgos**, con alcance, esfuerzo, riesgo, encaje y motivo en pocas líneas. El issue se abre solo si la persona lo pide; si se decide resolverlo, entra en `docs/roadmap.md` enlazándolo.
- **Retomar:** si un trabajo va a quedar a medias (lo pide la persona o hay un aviso), y en uno largo al terminar cada paso, anota donde ya se sigue (su plan en `docs/specs/`, su issue o su solicitud; si no hay, un plan allí) qué falta, lo decidido y lo no comprobado, sin repetir código, Git ni spec, y sin secretos ni datos personales. Nunca en notas sueltas ni solo en tu memoria; publicarlo pide permiso. Al continuar, contrástalo con el estado real.
- La ceremonia sigue el riesgo del cambio (ODD): uno de alto riesgo va en su rama y con la prueba escrita antes; uno solo de documentos no pide prueba nueva. La aprobación nunca se relaja. La lista y los niveles: `docs/guidelines/testing.md`.
- Para especificar, planificar, probar, depurar y revisar, usa las skills de agent-skills. En Git, documentos y estructura mandan estas reglas y `docs/guidelines/`.

### Herramientas del proyecto

- agent-skills: `claude plugin marketplace add addyosmani/agent-skills` y `claude plugin install agent-skills@addy-agent-skills` (en Codex, `codex plugin marketplace add addyosmani/agent-skills` y `codex plugin add agent-skills@agent-skills`).
- Ponytail: copiado en `.claude/skills/` y `.agents/skills/` con su licencia (no incluido en este ejemplo).
- Archify: por persona, en `~/.claude/skills/` y `~/.agents/skills/`; cada persona la instala con `/aps:update` (este ejemplo no tiene el flujo de arquitectura).
- release-please, Dependabot y los flujos de `.github/workflows/`: se ejecutan solos en GitHub.
- aps, este estándar: `claude plugin marketplace add williamslml/agentic-project-standard` y `claude plugin install aps@agentic-project-standard` (en Codex, `codex plugin marketplace add williamslml/agentic-project-standard` y `codex plugin add aps@agentic-project-standard`, y aprobar sus hooks con `/hooks`).
<!-- agentic-project-standard:end -->
