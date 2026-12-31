# 0030. Un comando para unificar los commits sin subir

| Status | Date |
|---|---|
| Superseded by 2026-12-31-agrupar-los-cambios-pequenos | 2026-12-30 |

## Contexto
Una rama acumula erratas y retoques que no se revisan ni se deshacen solos. El estándar prohibía reescribir lo subido para juntar commits, pero no decía cómo juntar lo que aún no se subió.

## Decisión
La skill `squash` une los commits pequeños sin subir y conserva los grandes, con el mismo contenido final, una copia local previa y un plan que la persona aprueba. Se ejecuta con `/aps:squash` y también cuando la persona lo pide con sus palabras.

En el filtro pide el plan antes y, tras el sí, se cierra como `/aps:fix`: rigen las reglas normales, así que no gana ningún permiso y cada push sigue pidiendo su diálogo. Lo ya subido o una rama permanente solo se reescribe si se pide de forma expresa.

## Alternativas
- El paso `aplicar` de `init` y `update`: no deja hacer commits ni ejecutar las comprobaciones del proyecto.
- Un paso propio que niegue el push: otro contrato para algo que el diálogo ya cubre, y cerraría la reescritura pedida de lo subido.
- Solo por comando: la persona lo pide con palabras como "junta los commits".

## Consecuencias
- Es la única skill que el asistente puede activar sin su comando. Pedida así, el filtro no exige el plan antes: lo exige la skill.
- El filtro deja fuera de las reglas de nombres la orden `git branch copia/<rama>-<fecha-hora>`, y solo esa.
