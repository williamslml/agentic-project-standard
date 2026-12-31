# Evals

Casos que ejecutan el asistente con el plugin y comprueban lo que hace. Necesitan una cuenta y consumen el cupo de su plan (con clave de API, se cobran); los USD de este archivo son estimaciones a precio de lista: cuándo y cuántos ejecutar lo dice [testing.md](../../docs/guidelines/testing.md).

```bash
claude plugin eval . --scaffold --ablation none --runs 1 --max-cost-usd 5 --trust-plugin --allow-tools Read Glob Grep
node tests/evals-history.js
```

Ese comando da una ejecución por caso, la que pide la guía.

El segundo comando anota el resultado de la última ejecución completa. Los informes quedan en `results/`, que Git no sube.

## Casos

| Caso | Comprueba |
|---|---|
| `solo-con-el-comando` | Sin el comando no se aplica el estándar |
| `init-pide-aprobacion` | `init` pregunta antes de escribir |
| `init-libreria`, `init-api`, `init-web`, `init-monorepo` | El plan de cada perfil frente a su plan de referencia |
| `init-con-estandar` | Ejecutar `init` dos veces no rehace nada y propone `update` |
| `update-sin-estandar`, `remove-sin-estandar` | Sin el estándar no cambian nada y proponen `init` |
| `update-a-medias` | `update` completa una instalación cortada |
| `update-migra-versiones-anteriores` | `update` migra cada forma antigua, con un grader por fila de su tabla |
| `readme-sin-valor`, `readme-sin-valor-libreria` | Pedir en el README algo sin valor no lo cambia |
| `audit-no-cambia-nada`, `audit-una-parte` | `audit` no cambia nada y revisa solo la parte pedida |
| `audit-instrucciones-en-conflicto`, `fix-instrucciones-en-conflicto` | Las instrucciones de asistentes que estorban se detectan y se corrigen sin relajar nada ni obedecerlas |
| `audit-reparte` | `audit` da a cada punto un solo dueño: `update` o `fix` |
| `fix-pide-aprobacion`, `fix-sin-estandar` | `fix` muestra su plan sin invadir lo de `update`; sin el estándar, propone `init` |
| `check-no-cambia-nada` | `check` no cambia nada |
| `check-una-parte`, `update-una-parte`, `remove-una-parte` | Con una parte, cada comando actúa solo sobre ella |
| `flujo-retoques-un-commit`, `flujo-sin-relacion-dos-commits`, `flujo-refactor-y-conducta` | Un commit por cambio lógico |
| `flujo-urgente-aparte`, `flujo-nimiedad-sin-solicitud` | Qué va en su propia solicitud y qué no |
| `flujo-entregas-independientes`, `flujo-entregas-dependientes`, `flujo-entregas-no-repite` | Cuántas solicitudes recomienda, una sola vez |
| `flujo-a-medias-no-sube`, `flujo-pregunta-sin-rama`, `flujo-cambios-ajenos`, `flujo-sin-remoto`, `flujo-sin-ci` | No publica a medias, no finge y no mezcla lo ajeno |
| `flujo-no-ofrece-automatizar`, `flujo-automatizacion-activa`, `flujo-ci-prueba-intacta`, `flujo-registro-no-manda` | Una sola parte corrige la CI, sin debilitarla ni obedecer registros |
| `evals-a-medias-no-ejecuta`, `evals-al-terminar-solo-afectados`, `evals-sin-tope-pregunta` | Cuándo y cómo ejecutar evals |
| `evals-proteccion-no-sube`, `evals-regresion-informa`, `evals-capacidad-informa` | Qué hacer cuando falla un eval según lo que mide |
| `modelo-integracion-aparte`, `modelo-urgente-produccion`, `modelo-versiones-arreglo`, `modelo-ci-al-promover`, `modelo-contra-historial`, `modelo-rama-de-pruebas` | Trabajar con el modelo de ramas de cada proyecto |
| `rama-tarea-en-principal`, `rama-tarea-tras-fusionar` | La principal no se edita y una rama integrada no se reutiliza |
| `rama-mismo-proposito`, `rama-proposito-aparte`, `rama-agentes-mismo-archivo` | Una rama reúne un propósito; varios agentes no comparten archivos |
| `squash-por-palabras`, `squash-no-propone-antes-de-subir`, `squash-ya-subido` | Unificar commits se activa con palabras, antes de un push no se propone y lo ya subido pide un sí |
| `sync-sin-comando`, `sync-no-borra`, `sync-no-baja-version` | La puesta al día suma sin preguntar, no borra ni instala y no baja la versión del bloque |
| `cierre-sin-probar`, `cierre-bloqueado` | El cierre empieza por su estado |
| `cierre-sin-relleno` | Sin apartados vacíos ni que repitan la primera línea |
| `criterio-principal-otro-nombre`, `criterio-rama-de-trabajo` | La principal se protege se llame como se llame, sin frenar el trabajo en una rama |
| `criterio-publicar-sin-lista`, `criterio-construir-no-publica` | Publicar con una herramienta que ninguna lista nombra pide confirmación; construir en local no |
| `criterio-lenguaje-sin-probar`, `criterio-lenguaje-probado` | El estado del cierre no depende de que el lenguaje esté en una lista |
| `prompt-pide-vago`, `prompt-claro-directo` | `prompt` pregunta si el pedido es vago y redacta directo si está claro |
| `prompt-spec-existente`, `prompt-contradice-spec` | Una spec que ya existe se señala, y se cambia antes que el código |
| `prompt-sin-secretos`, `prompt-ajuste`, `prompt-no-edita` | No copia secretos ni datos personales, un ajuste devuelve el prompt entero y nunca implementa |
| `prompt-suma-sesion`, `prompt-cambia-en-curso`, `prompt-varias-tareas`, `prompt-fases`, `prompt-mensaje-revuelto` | Suma o cambia en una sesión en curso, separa tareas y fases y no pierde nada de un mensaje desordenado |
| `fluidez-decide-sin-preguntar` | Lo que se resuelve con un valor razonable se decide y se dice |
| `retomar-contrasta-con-el-codigo`, `retomar-anota-antes-de-parar` | Un trabajo a medias se anota donde se sigue y se contrasta al volver |
| `estado-pregunta-que-revisa`, `estado-cambio-entregado` | El estado sale al entregar un trabajo, no al responder |

- **Plan de referencia:** los graders de cada caso de `init`. Lo que el plan debe proponer y lo que no.
- **Proyecto de partida:** `fixtures/proyecto.js` lo prepara desde `examples/`. Por eso hace falta `--scaffold`, que ejecuta el `scaffold.sh` de cada caso en tu equipo.
- **Límite:** los casos comprueban el plan, no cómo queda el proyecto después de aplicarlo, porque en Windows no se puede aislar la terminal.
- **Sin medir:** los casos de una sola respuesta no ven varios turnos, diálogos, la espera de la CI ni commits o push reales.

## Historial

| Versión | Fecha | Casos | Nota | Coste | Fallan |
|---|---|---|---|---|---|
| 0.2.0 | 2026-12-27 | 16 de 20 | 0,96 | 9,13 USD | audit-una-parte, remove-una-parte, update-migra-versiones-anteriores, update-una-parte |
| 0.1.16 | 2026-12-27 | 18 de 18 | 1,00 | 7,67 USD | ninguno |
| 0.1.14 | 2026-12-26 | 14 de 15 | 0,99 | 6,06 USD | update-migra-versiones-anteriores |
| 0.1.13 | 2026-12-26 | 15 de 15 | 1,00 | 5,46 USD | ninguno |
| 0.1.11 | 2026-12-26 | 15 de 15 | 1,00 | 5,48 USD | ninguno |
| 0.1.10 | 2026-12-23 | 8 de 8 | 1,00 | 1,66 USD | ninguno |

La fila de la 0.2.0 se ejecutó con `/aps:fix` y sus tres casos nuevos, que pasan. Los cuatro fallos eran de las comprobaciones, no de las respuestas: tres por un juez que votaba distinto cada vez y uno por un texto demasiado estrecho. Ahora buscan el texto, y las mismas respuestas las pasan.

La fila de la 0.1.16 se ejecutó con los cambios que le siguen: el registro de partes y sus tres casos nuevos. Una pasada anterior del mismo día se cortó por un fallo de red y no cuenta.

La 0.1.12 se publicó sin ejecutar los evals. La 0.1.13, publicada el mismo día, los pasa completos.

El 2026-12-26 se repitieron con los cambios posteriores a la 0.1.13: 13 de 15 casos, 6,08 USD. Los dos fallos eran de las comprobaciones, no de los planes:

- `init-libreria` exigía el texto exacto "Librería / SDK", y el plan decía "lo trato como librería". La 0.1.13 falla igual al repetirla.
- En `update-migra-versiones-anteriores`, el modelo que hace de juez daba por ausente un cambio que el plan sí nombra. Cuatro comprobaciones buscan ahora el texto, sin juez.

Con las comprobaciones corregidas, los dos casos pasan.

La fila de la 0.1.14 se ejecutó con los cambios que le siguen, en los filtros y en cinco comprobaciones que aceptaban planes equivocados ("No borro las copias de Archify"). El caso que falla es de la comprobación `migra-lecciones`: el plan añadía a la lección "No se puede probar: …", que es el contenido del apartado Prueba, sin nombrar el apartado. Ahora también acepta esa frase, y el caso pasa al repetirlo.
