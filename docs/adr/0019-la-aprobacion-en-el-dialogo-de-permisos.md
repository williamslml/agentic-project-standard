# 0019. La aprobación se da en el diálogo de permisos, no con frases

| Status | Date |
|---|---|
| Accepted | 2026-12-27 |

## Contexto
El filtro decidía si la persona había aprobado un commit, un push, una solicitud o un merge leyendo su mensaje con listas de palabras. Cada forma nueva de decirlo pedía otra excepción, y cada excepción aprobaba de más en otra frase. Entender el lenguaje con expresiones regulares no tiene final.

## Decisión
El filtro no lee el chat para aprobar: la aprobación la da la persona en un diálogo.

- Ante una orden que sube algo y cumple las reglas, responde `ask` y Claude Code muestra su diálogo con la orden.
- En Codex, donde un filtro no puede preguntar, preguntan las reglas de `.codex/rules/git.rules`. El filtro solo deja pasar órdenes simples (sin redirecciones, tuberías, variables ni otra terminal) y con una regla que pregunte; lo demás lo bloquea.
- Una regla rota bloquea. Para saltarla, el asistente repite la orden terminada en `# aps:exception` y decide la persona en el mismo diálogo.
- Con los permisos saltados (`bypassPermissions`) se bloquea todo lo que habría que preguntar.
- Si el filtro falla o se queda sin tiempo con una orden que sube algo, pregunta; en Codex, la bloquea.

## Alternativas
- Más frases y más excepciones: es lo que se intentó y no converge.
- Que un modelo juzgue el mensaje (hook de tipo `prompt`): sigue siendo una interpretación, cuesta en cada orden y Codex no lo admite.
- Permisos `ask` en la configuración de Claude Code: un plugin no puede distribuirlos.

## Consecuencias
- Riesgo aceptado: el filtro no puede saber si Codex cargó las reglas. En un proyecto sin confianza, o en una sesión abierta antes de crearlas, una orden simple sube sin preguntar. Tras `init` o `update` hay que confiar en el proyecto y reiniciar Codex.
- Modifica lo que los ADR 0011, 0012 y 0016 dicen sobre aprobar y saltar reglas con frases.
- Aprueba la persona viendo la orden exacta: las condiciones, los destinos y las excepciones ya no se adivinan.
- Hay un clic por orden. El commit, el push y la solicitud pueden ir en una sola orden y se preguntan una vez; en Codex, una por regla.
- Se retiran la aprobación y las excepciones por frases, con sus corpus. El sí a un plan de `/aps:` sigue leyendo frases: en Codex no hay diálogo que lo sustituya.
- En Codex, o con los permisos saltados, una regla no se salta ni se instala una dependencia: lo hace la persona por su cuenta.
- Sin comprobar en una sesión real: cómo se muestra el diálogo en Claude Code.
- Comprobado en Codex 0.172.0 (`app-server`, Windows, con un modelo local simulado): en un proyecto de confianza, las reglas piden aprobación para el commit y el push. Las reglas son de prefijo y no reconocen `git -C ruta commit`: esa forma la bloquea el filtro. Sin probar allí la solicitud, el merge ni la sesión interactiva.
