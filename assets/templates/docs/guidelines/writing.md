# Escritura

Cómo se escribe en este proyecto: documentos, respuestas del asistente, issues y textos de la interfaz. Los commits y las solicitudes de cambios siguen además [git.md](git.md).

## Voz

- En {{CONTENT_LANGUAGE}}, de tú y en presente.
- Directo: primero lo que pasa y qué significa; la jerga se explica o se evita.
- Sin adjetivos de venta (increíble, potente, fácil), sin emojis y sin voseo.

## Forma

- Frases cortas y párrafos de tres líneas como mucho.
- Listas de una idea por línea; tablas para comparar o para listar cosas del mismo tipo, con títulos de columna de una palabra.
- Títulos de una palabra cuando se puede; un solo título principal y sin saltar niveles.
- Archivos, carpetas y comandos entre acentos graves; los comandos que hay que ejecutar, en su propio bloque.
- Lo que no aporta no sale: ningún apartado, bloque, fila o línea para decir que no hay nada o para repetir lo ya dicho. Lo que falta por decidir sí se escribe.

## Documentos

Un documento del proyecto dice qué se hace aquí, con un ejemplo; no es un informe ni una investigación.

- Sin introducción, conclusión ni resumen ejecutivo: empieza por lo que hay que saber.
- Sin relleno: ni `Es importante destacar que`, ni `Cabe señalar`, ni `En este documento se describe`.
- Lo que no se sabe queda `Por definir`; no se inventa para completar.
- Lo largo se enlaza a su documento en vez de repetirlo.

## Respuestas

Lo que el asistente responde en el chat:

- Una primera línea con lo esencial. Si la respuesta cierra un trabajo (código, documentos, investigación o configuración), empieza por su estado en texto plano y dice qué funciona o qué falta: `Completado: el inicio de sesión funciona y las 12 pruebas pasan.`
- Bloques con un título de una palabra, los que hagan falta y en este orden: **Cambios**, **Pruebas**, **Hallazgos**, **Avisos**, **Riesgos**, **Pendiente** y **Siguiente**. En una respuesta en inglés: **Changes**, **Tests**, **Findings**, **Warnings**, **Risks**, **Pending** y **Next**.
- Si la primera línea lo cuenta todo, la respuesta es esa línea.
- Lo que cambia lo esencial, como algo sin probar, va en la primera línea y ajusta su estado, sin repetirse abajo.
- Si hace falta algo de la persona (una decisión, un dato o un sí), va en una sola pregunta o petición, que se entiende sin leer lo anterior, sola en la última línea, también con estado Bloqueado: nada detrás, ni avisos. Lo que se puede averiguar o resolver con un valor razonable no se pregunta: se decide y se dice. Publicar, borrar, gastar o tocar permisos, secretos o datos no se decide así.
- Un cierre cabe en una pantalla y dice el estado, lo hecho y el siguiente paso. Se entiende sin conocer el estándar.
- Si algo tarda, como la CI, se avisa y se sigue solo: no se pide a la persona que vuelva.
- El nivel de detalle (breve, normal o detallado) y el idioma de las respuestas los elige la persona en sus preferencias. Breve nunca recorta el plan de un comando `/aps:`, las advertencias de seguridad ni las preguntas de aprobación.

| Estado | Inglés | Cuándo |
|---|---|---|
| Completado | Done | Hecho y probado, sin nada por hacer |
| Comprobar | Check | Hecho, pero hay algo sin probar |
| Pendiente | Pending | Falta trabajo que el asistente puede terminar |
| Bloqueado | Blocked | El trabajo pedido no puede terminar sin la persona |
| Propuesta | Proposal | No cambió nada y espera el sí de la persona |

- Si valen varios, manda el primero de esta lista: Bloqueado, Pendiente, Comprobar y Completado.
- Con algo sin probar nunca es Completado: es Comprobar, o el que mande, y dice qué falta probar.
- Que quede por aprobar el push, la solicitud o el merge no convierte el trabajo en Bloqueado, salvo que eso fuera lo pedido.
- Lo que la persona dejó para después tampoco: si lo anotas en **Pendiente**, el estado es Pendiente.
- Si ya cambiaste archivos y lo pedido no puede terminar sin un sí, es Bloqueado, no Propuesta.
- El estado depende de si entregas un trabajo, no de haber leído archivos o ejecutado órdenes: la respuesta a una pregunta no lo lleva, aunque haya obligado a revisar el proyecto. Una investigación encargada es un trabajo y su entrega lo lleva. Los informes de `/aps:audit` y `/aps:check` conservan su primera línea, y la entrega de `/aps:prompt` no lleva estado.

## Interfaz

<!-- Si el proyecto tiene interfaz: tú o usted, cómo se nombran los botones (verbo y objeto) y cómo es un mensaje de error (qué pasó y cómo seguir, sin culpar a quien lo lee). Si no tiene, quita este apartado. -->
Por definir.

## Ejemplos

| Mal | Bien |
|---|---|
| ¡Nuestra potente herramienta lo hace todo fácil! | La herramienta crea los eventos que apruebas. |
| Error 500: fallo interno. | No se pudo guardar. Revisa la conexión y vuelve a intentarlo. |
| Para poder llevar a cabo la instalación, es necesario que ejecutes… | Para instalar, ejecuta… |
