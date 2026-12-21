# Archify analiza su propia copia

| Status | Date | Occurrences |
|---|---|---|
| Adopted | 2026-12-10 | 1 |

## Cuándo aplica

Al ejecutar en la CI una herramienta de análisis de código que el proyecto lleva copiada dentro, como Archify en `.agents/skills/`.

## Problema

El flujo de arquitectura analizaba todo el repositorio, incluida la copia de Archify, y fallaba por un ciclo de imports del código de Archify, no del proyecto. Además, esa copia trae archivos de otros lenguajes que el proyecto no usa.

## Solución

El flujo crea una configuración con la lista de exclusión por defecto de Archify más `.agents/` y `.claude/`. Está en la plantilla `.github/workflows/architecture.yml`. Comprobado en un repositorio de prueba: sin la exclusión fallaba; con ella pasa, y un ciclo de imports en el código del proyecto lo detecta y señala el archivo. Desde el [ADR 0005](../adr/0005-archify-por-persona.md), la CI descarga Archify fuera del proyecto; la exclusión se mantiene para las demás skills copiadas.

## Prueba

La CI lo comprueba en cada solicitud con `.github/workflows/architecture.yml`, que excluye las copias.

## Evidencia

- 2026-12-10: repositorio de prueba con el ejemplo de API Node y Archify v3.3.5.
