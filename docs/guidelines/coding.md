# Código

Las reglas de este repositorio: Markdown, filtros en JavaScript (`scripts/`) y comprobaciones en Python (`tests/`). Cómo se escriben los textos, en [writing.md](writing.md).

## Nombres

- Carpetas, archivos, claves y marcas en inglés estándar.
- Las marcas de las plantillas en mayúsculas con guiones bajos: `{{TEST_COMMAND}}`.

## Formato

- Ruff revisa y formatea `tests/` con la configuración de `ruff.toml`; la CI lo comprueba en cada solicitud de cambios.
- Los filtros en JavaScript usan solo Node.js 18 o superior, sin paquetes, en CommonJS.

## Errores

- `tests/check.py` y `scripts/validate.js` no se detienen en el primer problema: los reúnen todos, los imprimen con su archivo y terminan con código 1.
- Un hook que falla por un error propio deja seguir y lo anota en `aps-hooks/errores.log`, en la carpeta temporal del sistema: un filtro roto no bloquea a nadie.

## Prohibido

- Nombres propios donde existe uno estándar: en el plugin, `skills/`, `references/` y `assets/`, como pide la especificación de skills.
- Fijar versiones de herramientas en el estándar o en la skill: siempre se consulta la última.
- Que una plantilla cite archivos de este repositorio: se copia a otros proyectos.
