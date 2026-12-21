# 0014. Cada lección con la prueba que impide que el error vuelva

| Status | Date |
|---|---|
| Accepted | 2026-12-21 |

## Contexto

Una lección dice cómo evitar un error, pero nada garantizaba que no volviera: algunas tenían una prueba y otras dependían de que alguien la leyera (issue 55).

## Decisión

Cada lección tiene un apartado **Prueba** con la ruta de la prueba o el eval que impide que el error vuelva, o `No se puede probar:` y el motivo. `validate.js` comprueba el apartado y que las rutas existan; una lección `Obsolete` queda fuera.

## Alternativas

- Solo una fila de auditoría: se revisa tarde y a mano.
- Exigir siempre una prueba: algunos errores son de criterio o de una sesión real, y obligaría a inventar pruebas que no comprueban nada.

## Consecuencias

- Las lecciones anteriores sin el apartado fallan en `validate.js` y al editarlas; `/aps:update` propone añadirlo.
- Escribir una lección cuesta un poco más.
