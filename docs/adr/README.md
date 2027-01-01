# Decisiones de arquitectura

Una decisión por archivo, `AAAA-MM-DD-titulo-en-kebab-case.md`, con la fecha en que se crea, para que dos ramas no choquen. Los ya numerados (`0001-…`) no se renombran. La fila nueva va al final de su tabla; si dos ramas chocan ahí, se quedan las dos.

## Vigentes

<!-- Una fila por ADR: | [AAAA-MM-DD](AAAA-MM-DD-titulo.md) | Qué se decidió | Accepted | -->

| ADR | Decisión | Estado |
|---|---|---|
| [0001](0001-distribuir-como-skill.md) | Distribuir el estándar como un plugin de skills, sin programa propio | Accepted |
| [0002](0002-nombres-en-ingles-contenido-en-espanol.md) | Nombres estándar en inglés y contenido en español | Accepted |
| [0003](0003-catalogo-una-herramienta-por-necesidad.md) | Catálogo con una herramienta por necesidad | Accepted |
| [0004](0004-estructura-del-plugin.md) | Estructura del plugin con nombres estándar: `skills/`, `references/` y `assets/templates/` | Accepted |
| [0005](0005-archify-por-persona.md) | Archify por persona y descargado en la CI, no copiado en el proyecto | Accepted |
| [0006](0006-filtros-en-javascript.md) | Filtros en JavaScript: un validador por paso y hooks para Claude Code y Codex | Accepted |
| [0007](0007-historia-reiniciada-en-la-0-1-0.md) | La historia de `main` empieza en la 0.1.0 y ya no se reescribe | Accepted |
| [0008](0008-commits-del-2026-12-11-unificados.md) | Los commits del 2026-12-11 se unifican en uno, a petición de la persona | Accepted |
| [0009](0009-eslint-y-prettier.md) | ESLint y Prettier como herramientas de desarrollo para los filtros | Accepted |
| [0010](0010-commits-de-las-versiones-0-1-4-a-0-1-7-unificados.md) | Los commits de las versiones 0.1.4 a 0.1.7 se unifican en uno, a petición de la persona | Accepted |
| [0011](0011-ceremonia-segun-el-riesgo-y-evaluar-antes-de-descartar.md) | Ceremonia según el riesgo (ODD) y evaluar antes de descartar | Accepted |
| [0012](0012-recibo-de-las-pruebas-antes-de-subir-codigo.md) | Recibo de las pruebas antes de subir código (RDD) | Accepted |
| [0013](0013-lectura-minima-al-empezar.md) | Lectura mínima al empezar: mapa de lectura, índices y topes de tamaño | Accepted |
| [0014](0014-cada-leccion-con-su-prueba.md) | Cada lección con la prueba que impide que el error vuelva | Accepted |
| [0015](0015-procedencia-de-cada-version.md) | Procedencia de cada versión publicada, sin claves guardadas y sin firmar etiquetas | Accepted |
| [0016](0016-vocabulario-de-los-filtros-por-idioma.md) | El vocabulario de los filtros vive en datos por idioma, dentro del plugin | Accepted |
| [0017](0017-registro-unico-de-partes.md) | Un registro único de partes, que todos los comandos reciben igual, y una tabla de comandos en los hooks | Accepted |
| [0018](0018-un-dueno-por-punto.md) | Un comando para corregir, y un solo dueño para cada punto que no se cumple | Accepted |
| [0019](0019-la-aprobacion-en-el-dialogo-de-permisos.md) | La aprobación se da en el diálogo de permisos, no con frases | Accepted |
| [0020](0020-reglas-del-readme-al-escribirlo.md) | Las reglas del README se entregan al ir a escribirlo, sin otro diálogo | Accepted |
| [0021](0021-menos-interrupciones-sin-bajar-la-guardia.md) | Se pregunta solo lo que sale del equipo y la forma se avisa; reemplaza en parte 0019 y 0020 | Accepted |
| [0022](0022-un-comando-que-solo-redacta-el-prompt.md) | Un comando que solo redacta el prompt, sin implementar ni escribir specs | Accepted |
| [0023](0023-evals-que-informan-segun-lo-que-miden.md) | Los evals informan: cada caso una vez y solo una protección que falla bloquea | Accepted |
| [0024](0024-criterio-antes-que-casos-fijos.md) | Criterio antes que casos fijos: lo fijo solo protege, en un sitio y con su motivo | Accepted |
| [0025](0025-trabajar-con-el-modelo-de-ramas-de-cada-proyecto.md) | Las ramas permanentes se declaran por su papel y se cuidan como la principal | Accepted |
| [0026](0026-una-rama-por-proposito.md) | Una rama por propósito y nada entra solo en una permanente | Accepted |
| [0027](0027-corregir-las-instrucciones-de-los-asistentes-que-estorban.md) | Los comandos corrigen las instrucciones de asistentes que estorban | Accepted |
| [0028](0028-un-flujo-que-no-hace-repetir.md) | Ningún filtro hace repetir una respuesta; reemplaza en parte 0011, 0020 y 0021 | Accepted |
| [0029](0029-fusionar-varias-solicitudes-con-una-confirmacion.md) | Varias solicitudes listas se fusionan con una sola confirmación | Accepted |
| [0031](0031-no-ejecutar-para-descubrir-errores.md) | Nada caro se ejecuta para descubrir errores, y un eval solo con la auditoría limpia; reemplaza en parte 0023 | Accepted |
| [0032](0032-subir-sin-dialogo-por-opcion-personal.md) | Subir ramas de trabajo sin diálogo, por opción personal, y una tanda que sobrevive a los mensajes | Proposed |
| [0033](0033-sincronizar-sin-preguntar.md) | El estándar se pone al día sin comando, sin plan y sin preguntas, solo sumando | Accepted |
| [0034](0034-una-tabla-de-gravedad-para-los-filtros.md) | La gravedad de cada filtro está en una tabla: lo que no merece un diálogo solo avisa | Accepted |
| [2026-12-31](2026-12-31-escribir-el-readme-sin-filtro-previo.md) | Escribir el README no tiene filtro previo; reemplaza en parte 0020, 0028 y 0034 | Accepted |
| [2026-12-31](2026-12-31-agrupar-los-cambios-pequenos.md) | Los cambios pequeños se agrupan en la rama del día; reemplaza 0030 y en parte 0026 | Accepted |
| [2026-12-31](2026-12-31-perfil-plugin-skill.md) | Los plugins y las skills tienen su propio perfil, Plugin / Skill | Accepted |
| [2026-12-31](2026-12-31-limpiar-las-ramas-de-los-agentes.md) | Las ramas de los agentes ya integradas se borran solas | Accepted |

## Reemplazadas

| ADR | Decisión | Reemplazo |
|---|---|---|
| [0030](0030-unificar-commits-sin-subir.md) | `/aps:squash` une los commits pequeños sin subir y también se activa al pedirlo | [2026-12-31](2026-12-31-agrupar-los-cambios-pequenos.md) |

## Formato

```markdown
# AAAA-MM-DD. Título de la decisión

| Status | Date |
|---|---|
| Proposed | AAAA-MM-DD |

## Contexto
Qué problema hay y qué restricciones lo condicionan.

## Decisión
Qué se elige, en una o dos frases.

## Alternativas
- Opción considerada: por qué no se eligió.

## Consecuencias
- Qué se gana, qué se pierde y qué cambia para quien trabaja en el proyecto.
```

`Status`: `Proposed`, `Accepted`, `Deprecated` o `Superseded by AAAA-MM-DD-titulo`. Un ADR reemplazado no se borra: pasa a "Reemplazadas".
