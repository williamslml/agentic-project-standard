# Lecciones aprendidas

Algo no obvio que costó tiempo y puede repetirse. Un archivo por lección, `titulo-en-kebab-case.md`. La fila nueva va al final de su tabla; si dos ramas chocan ahí, se quedan las dos.

## Cuándo registrar

- Un error no era obvio y puede repetirse, la persona corrige algo que el asistente debía saber o un incidente deja una enseñanza: lección nueva, con 1 aparición.
- La lección vuelve a servir en un caso independiente: se suma una aparición con su evidencia.
- Con 3 apariciones se propone convertirla en regla de la guía que corresponda o de `AGENTS.md`. Nunca se aplica sin aprobación.

## Vigentes

<!-- Una fila por lección: | [Título](titulo.md) | Cuándo vuelve a servir | 1 | -->

| Lección | Aplica | Apariciones |
|---|---|---|
| [Codex ignora la invocación explícita](codex-ignora-la-invocacion-explicita.md) | Al publicar una skill que solo debe ejecutarse con su comando | 1 |
| [Codex en Windows no ejecuta los hooks del plugin](codex-en-windows-no-ejecuta-los-hooks-del-plugin.md) | Al actualizar el plugin en Codex, o al cambiar el comando de un hook | 1 |
| [La prueba usaba otra frase](la-prueba-usaba-otra-frase.md) | Al probar un filtro que reconoce un texto del estándar o una orden del asistente | 2 |

## Adoptadas

<!-- Las que ya son una regla, con el enlace a la regla. -->

| Lección | Regla |
|---|---|
| [Carpetas de skills protegidas](carpetas-de-skills-protegidas.md) | La regla de las carpetas protegidas en [references/tools.md](../../references/tools.md) |
| [Archify analiza su propia copia](archify-analiza-su-propia-copia.md) | La plantilla `.github/workflows/architecture.yml` |
| [Destino ignorado por Git](destino-ignorado-por-git.md) | "A un sitio que Git no ignore" en [references/files.md](../../references/files.md#documentos-fuera-de-lugar) y los hooks |
| [El asistente lee el plugin con la terminal](el-asistente-lee-el-plugin-con-la-terminal.md) | La cabecera de cada comando en `skills/` |
| [El asistente instala dependencias](el-asistente-instala-dependencias.md) | Regla 2 de [references/rules.md](../../references/rules.md) |
| [Nombres propios en lugar de estándar](nombres-propios-en-lugar-de-estandar.md) | [coding.md](../guidelines/coding.md) y [ADR 0004](../adr/0004-estructura-del-plugin.md) |
| [Subir sin aprobación](subir-sin-aprobacion.md) | [git.md](../../references/git.md#merge) y la plantilla de `AGENTS.md` |
| [Una solicitud por cada paso](una-solicitud-por-cada-paso.md) | [git.md](../../references/git.md#solicitudes-de-cambios) y la plantilla de `AGENTS.md` |

## Formato

```markdown
# Título corto de la lección

| Status | Date | Occurrences |
|---|---|---|
| Active | AAAA-MM-DD | 1 |

## Cuándo aplica
La situación en la que vuelve a servir.

## Problema
Qué pasó y por qué no era obvio.

## Solución
Qué hacer, de forma concreta.

## Prueba
La prueba o el eval que impide que vuelva, con su ruta: `tests/unit/registro.test.js`. Si no se puede probar, `No se puede probar:` y el motivo.

## Evidencia
- AAAA-MM-DD: dónde se vio (solicitud de cambios o incidente).
```

`Status`: `Active`, `Adopted` (con el enlace a la regla) u `Obsolete` (con el motivo). `Occurrences`: las veces independientes que ha vuelto a servir.
