# 0006. Filtros en JavaScript para que cada paso cumpla el estándar

| Status | Date |
|---|---|
| Accepted | 2026-12-11 |

## Contexto

El [ADR 0001](0001-distribuir-como-skill.md) dejó todo el trabajo al asistente, sin programa propio. Las pruebas en un proyecto real mostraron que, al ejecutar los comandos, el asistente se salta reglas que se pueden comprobar sin él: un README con siete secciones, dos preguntas en el plan o títulos que no son los estándar.

## Decisión

El plugin lleva filtros en JavaScript, sin dependencias. `scripts/validate.js` comprueba lo que crea cada paso y lo ejecuta la skill en Claude Code y en Codex. En Claude Code, los hooks de `hooks/hooks.json` validan cada archivo al escribirlo, revisan el formato de cada mensaje y bloquean lo que rompe una regla. Solo actúan mientras se ejecuta un comando `/aps:` y la persona responde a sus preguntas.

## Alternativas

- Seguir solo con instrucciones: es lo que falló en las pruebas.
- Hooks sin validador: Codex no los carga y se quedaría sin comprobación.
- Un programa que aplique el estándar entero: lo descartó el ADR 0001.

## Consecuencias

- Hace falta Node.js 18 o superior, que el README ya pedía.
- Las reglas que se comprueban viven en dos sitios: el texto de `references/` y `scripts/lib/`. Un cambio en una regla comprobable cambia los dos, con su prueba en `tests/scripts/`.
- Fuera de los comandos, los hooks no hacen nada, aunque el proyecto tenga el estándar: el resto del trabajo lo guían `AGENTS.md` y las guías, no el plugin.
