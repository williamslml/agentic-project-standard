# 0022. Un comando que solo redacta el prompt

| Status | Date |
|---|---|
| Accepted | 2026-12-28 |

## Contexto
La persona cuenta en pocas palabras lo que quiere y otra IA, o una herramienta de specs, necesita además saber del proyecto. Explicarlo a mano cuesta y, sin ese contexto, la otra IA adivina o repite lo que ya existe.

## Decisión
`/aps:prompt` (`$aps:prompt` en Codex) investiga el proyecto y entrega un prompt para copiar: uno, o uno por destinatario si la persona lo pide. No implementa, no escribe specs ni cambia archivos, y el prompt no lleva secretos.

- **Criterio, no guion:** la skill no fija preguntas, casos ni nombres de herramientas. La herramienta de specs se detecta en cada proyecto y se leen sus instrucciones.
- **Reparto con las specs:** el comando entrega la entrada (pedido y motivo, lo que existe y lo decidido). Preguntar, definir, planificar y repartir tareas es de la herramienta.
- **Filtros:** va como `lectura` en la tabla `COMMANDS` ([ADR 0017](0017-registro-unico-de-partes.md)) y recibe texto libre, no una parte del estándar.
- **Entrega:** sin estado ni bloques de cierre; como mucho, pocas líneas de aviso antes del prompt.

## Alternativas
- Que escriba la spec: repetiría el trabajo de la herramienta que ya usa el proyecto.
- Una plantilla fija de prompt: pediría lo que no aporta y fallaría fuera de los casos previstos.
- Que se active solo: cambiaría pedidos normales en prompts sin que nadie lo pida.

## Consecuencias
- El prompt depende de lo que se pueda leer en el proyecto; lo demás queda como supuesto a la vista.
- Tras entregar el prompt, la negación de leer secretos termina con el comando: en los ajustes posteriores la protege solo la regla de la skill.
- Los ajustes llegan con el comando ya cerrado: los gobierna la skill, no un filtro, porque reconocer un ajuste sería una lista de frases.
- Que no haya secretos en las búsquedas ni datos personales en el prompt es regla escrita: un filtro no los reconoce con seguridad.
