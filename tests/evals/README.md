# Evals

Casos que ejecutan el asistente con el plugin y comprueban lo que hace. Cuestan dinero y necesitan una cuenta, así que se ejecutan a mano una vez por versión.

```bash
claude plugin eval . --scaffold --ablation none --runs 1 --trust-plugin --allow-tools Read Glob Grep
node tests/evals-history.js
```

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
| `audit-no-cambia-nada`, `audit-una-parte` | `audit` no cambia nada y revisa solo la parte pedida |
| `check-no-cambia-nada` | `check` no cambia nada |
| `add-sin-documento` | `add` sin documento pregunta cuál |
| `check-una-parte`, `update-una-parte`, `remove-una-parte` | Con una parte, cada comando actúa solo sobre ella |

- **Plan de referencia:** los graders de cada caso de `init`. Lo que el plan debe proponer y lo que no.
- **Proyecto de partida:** `fixtures/proyecto.js` lo prepara desde `examples/`. Por eso hace falta `--scaffold`, que ejecuta el `scaffold.sh` de cada caso en tu equipo.
- **Límite:** los casos comprueban el plan, no cómo queda el proyecto después de aplicarlo, porque en Windows no se puede aislar la terminal.

## Historial

| Versión | Fecha | Casos | Nota | Coste | Fallan |
|---|---|---|---|---|---|
| 0.1.16 | 2026-12-27 | 18 de 18 | 1,00 | 7,67 USD | ninguno |
| 0.1.14 | 2026-12-26 | 14 de 15 | 0,99 | 6,06 USD | update-migra-versiones-anteriores |
| 0.1.13 | 2026-12-26 | 15 de 15 | 1,00 | 5,46 USD | ninguno |
| 0.1.11 | 2026-12-26 | 15 de 15 | 1,00 | 5,48 USD | ninguno |
| 0.1.10 | 2026-12-23 | 8 de 8 | 1,00 | 1,66 USD | ninguno |

La fila de la 0.1.16 se ejecutó con los cambios que le siguen: el registro de partes y sus tres casos nuevos. Una pasada anterior del mismo día se cortó por un fallo de red y no cuenta.

La 0.1.12 se publicó sin ejecutar los evals. La 0.1.13, publicada el mismo día, los pasa completos.

El 2026-12-26 se repitieron con los cambios posteriores a la 0.1.13: 13 de 15 casos, 6,08 USD. Los dos fallos eran de las comprobaciones, no de los planes:

- `init-libreria` exigía el texto exacto "Librería / SDK", y el plan decía "lo trato como librería". La 0.1.13 falla igual al repetirla.
- En `update-migra-versiones-anteriores`, el modelo que hace de juez daba por ausente un cambio que el plan sí nombra. Cuatro comprobaciones buscan ahora el texto, sin juez.

Con las comprobaciones corregidas, los dos casos pasan.

La fila de la 0.1.14 se ejecutó con los cambios que le siguen, en los filtros y en cinco comprobaciones que aceptaban planes equivocados ("No borro las copias de Archify"). El caso que falla es de la comprobación `migra-lecciones`: el plan añadía a la lección "No se puede probar: …", que es el contenido del apartado Prueba, sin nombrar el apartado. Ahora también acepta esa frase, y el caso pasa al repetirlo.
