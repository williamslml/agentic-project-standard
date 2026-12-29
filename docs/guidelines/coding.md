# Código

Las reglas de este repositorio: Markdown, filtros en JavaScript (`scripts/`) y comprobaciones en Python (`tests/`). Cómo se escriben los textos, en [writing.md](writing.md).

## Nombres

- Carpetas, archivos, claves y marcas en inglés estándar.
- Las marcas de las plantillas en mayúsculas con guiones bajos: `{{TEST_COMMAND}}`.

## Formato

- Ruff revisa y formatea `tests/` con la configuración de `ruff.toml`; la CI lo comprueba en cada solicitud de cambios.
- Los filtros en JavaScript usan solo Node.js 18 o superior, sin paquetes, en CommonJS.

## Criterio

- La regla completa, en [process.md](../../references/process.md#criterio-antes-que-casos-fijos). Lo que hoy queda fijo y por qué, en el [ADR 0024](../adr/0024-criterio-antes-que-casos-fijos.md).
- Una lista fija nueva lleva el motivo en un comentario a su lado, su prueba y una sola definición.
- Un caso de eval nuevo usa una situación que ninguna skill ni regla nombre.

## Errores

- `tests/check.py` y `scripts/validate.js` no se detienen en el primer problema: los reúnen todos, los imprimen con su archivo y terminan con código 1.
- Un hook que falla por un error propio deja seguir y lo anota en `aps-hooks/errores.log`, en la carpeta temporal del sistema: un filtro roto no bloquea a nadie.
- Un filtro no hace repetir una respuesta ni esperar por un detalle de forma: eso es una nota. Bloquear se reserva para lo que perjudica a la persona.

## Filtros

- Un filtro entiende cómo habla la persona: reconoce familias de palabras, no palabras exactas. Valen las formas con que se pide algo ("sube", "subes", "súbelo") y las maneras habituales de decir que sí ("vale", "procede", "termínalo").
- Las palabras no van en el filtro: viven en `scripts/lib/language.js`, un bloque por idioma con las mismas claves ([ADR 0016](../adr/0016-vocabulario-de-los-filtros-por-idioma.md)).
- Cada mensaje de un filtro o del validador se escribe en español y en inglés, con `say`. El idioma sale de la preferencia `Idioma`, del mensaje de la persona o del proyecto.
- El push y el merge no se aprueban con frases: el filtro responde `ask` y pregunta la aplicación ([ADR 0019](../adr/0019-la-aprobacion-en-el-dialogo-de-permisos.md), [ADR 0021](../adr/0021-menos-interrupciones-sin-bajar-la-guardia.md)). Cuando no hay que preguntar, no responde nada, nunca `allow`.
- Se bloquea solo lo que sale del equipo o no se deshace; la forma es una nota. Tampoco las excepciones: la regla bloquea y la marca `# aps:exception` la lleva al diálogo. Las frases quedan solo para el sí a un plan.
- Entender más no es aprobar más: una negación, un "espera" o contar algo ya hecho no aprueban nada, y ante la duda el filtro bloquea.
- Cada frase real que un filtro no entienda, o que apruebe de más, entra en el corpus de `tests/scripts/corpus.test.js` antes de corregirlo. Una palabra nueva solo entra si no aprueba nada que antes se bloqueaba.
- Una parte nueva del estándar es una fila de `references/parts.md`, con su plantilla y su fila en `references/files.md`; un comando nuevo, una fila de `COMMANDS` en `scripts/lib/hook.js`. Ni los comandos, ni el validador, ni los hooks llevan una lista propia ([ADR 0017](../adr/0017-registro-unico-de-partes.md)).

## Prohibido

- Nombres propios donde existe uno estándar: en el plugin, `skills/`, `references/` y `assets/`, como pide la especificación de skills.
- Fijar versiones de herramientas en el estándar o en la skill: siempre se consulta la última.
- Que una plantilla cite archivos de este repositorio: se copia a otros proyectos.
