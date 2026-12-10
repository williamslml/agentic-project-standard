# Código

Las reglas de este repositorio, que es casi todo Markdown más un script de comprobación.

## Nombres

- Carpetas, archivos, claves y marcas en inglés estándar; el contenido en español neutro.
- Las marcas de las plantillas en mayúsculas con guiones bajos: `{{TEST_COMMAND}}`.

## Formato

- Ruff revisa y formatea `tests/` con la configuración de `ruff.toml`; la CI lo comprueba en cada solicitud de cambios.

## Errores

- `tests/check.py` no se detiene en el primer problema: los reúne todos, los imprime con su archivo y línea, y termina con código 1.

## Prohibido

- Nombres propios donde existe uno estándar: en el plugin, `skills/`, `references/` y `assets/`, como pide la especificación de skills.
- Fijar versiones de herramientas en el estándar o en la skill: siempre se consulta la última.
- Que una plantilla cite archivos de este repositorio: se copia a otros proyectos.
- Emojis, voseo y títulos de columna de más de una palabra.
