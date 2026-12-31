# 2026-12-31. Perfil propio para plugins y skills

| Status | Date |
|---|---|
| Accepted | 2026-12-31 |

## Contexto
El estándar sirve para plugins y skills, pero no tenía perfil ni señal para reconocerlos: solo reservaba `tests/evals/` y la guía de uso. Un repositorio de skills acababa tratado como API o librería, con estructura y documentos que no le corresponden.

## Decisión
Se añade el perfil **Plugin / Skill** en `references/structure.md`. Se reconoce por `.claude-plugin/`, `.codex-plugin/`, `skills/<nombre>/SKILL.md` o un marketplace de Codex con un plugin propio, por paquete en un monorepo; las skills copiadas en `.claude/skills/` o `.agents/skills/` no cuentan. El validador usa la misma señal (`isPlugin`) para comprobar que release-please sube la versión de cada manifiesto.

## Alternativas
- Tratarlo como Librería / SDK: un plugin no tiene un punto de entrada que otro importe, y sus reglas de dependencia no sirven.
- Un rasgo encima de otro perfil: un repositorio sin código seguiría sin perfil.
- Plantillas propias para plugins: las que hay ya se filtran por lo detectado.
- Detectarlo también por las skills del proyecto: cualquier proyecto con `ponytail` pasaría a ser un plugin.

## Consecuencias
- Un repositorio con solo skills y manifiestos tiene perfil, sin documentos de API, interfaz, base ni despliegue.
- El perfil solo gana si no encaja ningún otro o las skills son claramente lo principal: una librería, una infraestructura, una aplicación móvil o un proyecto de datos que además publica un plugin conserva su perfil.
- La elección del perfil sigue siendo del asistente; lo determinista es la señal de plugin y la comprobación de versiones.
- Este repositorio pasa de Librería / SDK a Plugin / Skill.
