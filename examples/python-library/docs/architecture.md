# Arquitectura

## Módulos

<!-- Diagrama generado con Archify desde el código real: un nodo por módulo y una flecha por dependencia. -->
<!-- Escrito a mano desde los imports porque Archify aún no está instalado; regenéralo con la skill archify cuando esté. -->

```mermaid
flowchart LR
    entrada["slugkit (__init__.py)"] --> core["slugkit.core"]
    core --> stdlib["re, unicodedata (librería estándar)"]
```

| Módulo | Responsabilidad |
|---|---|
| `slugkit` (`__init__.py`) | Punto de entrada público: exporta `slugify` |
| `slugkit.core` | Implementa `slugify`: normaliza el texto, quita acentos y aplica el separador |

## Reglas de dependencia

Todo el código vive en `src/slugkit/` con un único punto de entrada público, `src/slugkit/__init__.py`; el resto es interno. Solo ese punto de entrada es contrato público: romperlo es un cambio incompatible y exige ADR y versión mayor.
