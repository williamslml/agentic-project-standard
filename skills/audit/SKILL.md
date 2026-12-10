---
name: audit
description: Comprueba si un proyecto cumple agentic-project-standard y da un informe por áreas, sin cambiar nada. Solo se ejecuta con el comando /aps:audit o $aps:audit.
disable-model-invocation: true
---

# Auditar el proyecto

**Solo con el comando.** Si la persona no escribió `/aps:audit` ni `$aps:audit`, no hagas nada de esto: dile que se ejecuta con ese comando y sigue con lo que pidió.

Antes de nada, lee [reglas y detección](../../references/rules.md). Las rutas son relativas a la raíz del plugin.

Solo se lee: no se cambia ni se ejecuta nada. Vale con o sin el estándar instalado.

| Área | Comprobación |
|---|---|
| Orden | Archivos fuera del mapa: `.md` sueltos en la raíz, documentación fuera de `docs/`, planes fuera de `docs/specs/`, borradores, notas, temporales y descargas. Para cada uno, a dónde moverlo o si sobra |
| Necesidades | Documentos y herramientas que el proyecto ya necesita y no tiene (hay `Dockerfile` y falta `deploy.md`; hay rutas HTTP y falta el contrato) |
| Secretos | Secretos o configuración escritos en el código; `.env` u otros secretos versionados; `.env.example` |
| Estructura | Perfil reconocible; nombres estándar de carpetas; código nuevo fuera de su ubicación; `.gitignore` y `.editorconfig` |
| Pruebas | Ubicación y nombres según el lenguaje; tipos separados; comando en el README y en `AGENTS.md` |
| Documentos | README con la estructura de [documents.md](../../references/documents.md#readme): cabecera, Instalación, una o dos secciones sobre el proyecto y Desarrollo con la licencia; bloque de `AGENTS.md`; índices al día; guías con todos sus apartados o `Por definir`; runbooks sin comprobar en más de seis meses; arquitectura que no coincide con los módulos |
| Aprendizaje | Lecciones con 3 o más apariciones sin convertir en regla; reglas adoptadas sin su lección |
| Git | Últimas 30 ramas y commits (más que al detectar, para ver la tendencia): formato, asuntos que cuentan el efecto, firmas de IA, merges por defecto, tags. En GitHub, los ajustes y las etiquetas |
| Comunidad | `LICENSE`; si es público o de equipo, `docs/roadmap.md`; si es público, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` y `CODEOWNERS` en `.github/` |

**Puntuación:** los puntos que se cumplen sobre los que aplican (los "No aplica" y los que no se pudieron comprobar no cuentan), en porcentaje.

El informe, con el formato de [Mensajes](../../references/rules.md#mensajes): una línea con la puntuación (`Cumple 22 de 27 puntos: 81 %`); una tabla por área con las columnas `Punto`, `Estado` y `Acción`, y en Estado **Cumple**, **No cumple** o **No aplica**, y en cada "No cumple" dónde y qué hacer; las tres correcciones con más impacto; la insignia con el resultado, lista para pegar en el README si la persona la quiere en HTML, como el resto de las insignias del README (`<a href="https://github.com/williamslml/agentic-project-standard"><img src="https://img.shields.io/badge/agentic--project--standard-81%25-<color>?style=for-the-badge" alt="agentic-project-standard 81 %"></a>`, con `22c55e` desde el 90 %, `eab308` desde el 70 % y `ef4444` por debajo); la oferta de ejecutar `/aps:update` para lo que se arregla solo; y, para el resto de los "No cumple", la oferta de registrar cada uno como issue con su etiqueta, preguntando una vez y sin abrir ninguno sin permiso ([documents.md](../../references/documents.md#roadmap)).
