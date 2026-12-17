# 0006. Filtros en JavaScript para que cada paso cumpla el estándar

| Status | Date |
|---|---|
| Accepted | 2026-12-11 |

## Contexto

El [ADR 0001](0001-distribuir-como-skill.md) dejó todo el trabajo al asistente, sin programa propio. Las pruebas en un proyecto real mostraron que el asistente se salta reglas que se pueden comprobar sin él: un README con siete secciones, dos preguntas en el plan o títulos que no son los estándar.

## Decisión

El plugin lleva filtros en JavaScript, sin dependencias:

- **Validador:** `scripts/validate.js` comprueba lo que crea cada paso, y lo ejecuta la skill.
- **Hooks:** los de `hooks/hooks.json`, en Claude Code y en Codex, actúan en todo lo que rige el estándar. En un proyecto con el estándar validan sus documentos, el mapa de la raíz y las reglas de Git.
- **Pasos:** durante `/aps:` van además por pasos (plan de solo lectura hasta el sí, aplicar sin tocar código ni subir nada, y lectura en la auditoría) y revisan el mensaje de cada paso.
- **Fuera del estándar:** en proyectos sin el estándar, fuera de los comandos, no hacen nada.

## Alternativas

- Seguir solo con instrucciones: es lo que falló en las pruebas.
- Hooks sin validador: sin aprobarlos con `/hooks`, o sin hooks en el asistente, no habría comprobación de cada paso.
- Un programa que aplique el estándar entero: lo descartó el ADR 0001.

## Consecuencias

- Hace falta Node.js 18 o superior, que el README ya pedía.
- Codex carga los mismos hooks del plugin (`hooks/hooks.json`, con `CLAUDE_PLUGIN_ROOT` por compatibilidad) después de aprobarlos con `/hooks`. Como Codex edita con `apply_patch` y suele escribir desde la terminal, los hooks leen el parche y los archivos que escribe cada comando.
- Las reglas que se comprueban viven en dos sitios: el texto de `references/` y `scripts/lib/`. Un cambio en una regla comprobable cambia los dos, con su prueba en `tests/scripts/`.
- Los hooks se aplican a toda sesión de Claude Code o de Codex con el plugin instalado en un proyecto con el estándar, pero solo a lo que el estándar rige: documentos, raíz y Git. El código y el resto del trabajo siguen libres.
- Si un hook bloquea algo legítimo, su mensaje dice qué regla aplica y dónde está escrita.
- Un fallo propio de un hook no bloquea: deja seguir y se anota en `aps-hooks/errores.log`, en la carpeta temporal del sistema, y `/aps:check` lo muestra. Cada bloqueo se anota en `aps-hooks/bloqueos.log`, solo en esa máquina, para buscar falsos positivos. Un estado de sesión de más de 12 horas se ignora.
