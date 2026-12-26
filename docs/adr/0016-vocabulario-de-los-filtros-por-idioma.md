# 0016. El vocabulario de los filtros vive en datos por idioma

| Status | Date |
|---|---|
| Accepted | 2026-12-26 |

## Contexto

El filtro de aprobación comparaba el mensaje de la persona con listas de palabras exactas, escritas en dos filtros distintos y solo en español. En una misma sesión no entendió "subes" ni "termínalo", y hubo que repetir la pregunta cinco veces. Un filtro sin modelo no entiende lenguaje: siempre compara texto con una lista. Lo que se puede decidir es dónde vive esa lista, cómo crece y qué hace cuando duda.

La primera versión solo alargó las listas. Cinco pasadas de una revisión independiente demostraron que cada palabra nueva aprobaba de más en alguna frase: "vale la pena?", "por supuesto que no" o "los precios suben" contaban como un sí o como pedir el push.

## Decisión

El vocabulario está en `scripts/lib/language.js`, un bloque por idioma con las mismas claves, y los filtros no llevan palabras propias. Vienen español e inglés, y se aplican a la vez. El vocabulario es del plugin: un proyecto no lo puede ampliar.

Los mensajes de los filtros y del validador también salen en los dos idiomas. El idioma no se pregunta: manda la preferencia `Idioma` del proyecto o de la persona; si no hay, el idioma del último mensaje de la persona; si no se distingue, el de `AGENTS.md`; y si no, español.

Entender más no puede significar aprobar más. Por eso el vocabulario es corto a propósito, y el mismo módulo decide con estas reglas, que no dependen del idioma:

- En el mensaje de la persona cuentan las formas con que se pide algo ("sube", "subes", "súbelo"), no las de contarlo ("subimos", "subido", "suben"). Para negar valen más formas ("no la subas").
- Un sí es la primera cláusula entera, sin pregunta. Lo que sigue lo deshace si trae un "pero", una condición, una negación o un freno ("vale, olvídalo", "sí, pero antes corrige el typo"); "sí, escríbelas" vale.
- Si la persona nombra una acción, el sí vale solo para esa: "vale, solo el commit" no aprueba el push.
- Un sí contesta a la pregunta con la que terminó el asistente, no a algo que nombró de pasada ni a una pregunta citada. Si esa pregunta propone esperar ("¿Omito el push?") o da a elegir ("¿Hago el merge o termino el arreglo?"), no aprueba nada.
- En el mensaje de la persona, una pregunta solo pide si alguna de sus cláusulas empieza pidiendo ("perfecto, ¿puedes subirlo?").
- Una negación vale para toda la lista ("no hagas commit, push ni merge"). "Menos" y "excepto" niegan solo la acción que llevan justo detrás: "todo menos el push".
- Nombrar una acción de pasada no es pedirla: justo detrás de una preposición ("antes del commit", "al pushear"), como condición ("si subes el timeout…"), como parte de otra cosa ("conflicto de merge", "merge conflicts"), cuando se dice que falló, cómo es o qué hizo ("el commit está roto", "el push de ayer tumbó producción"), cuando la persona se pregunta por ella ("revisa por qué el push tarda"), con el verbo de unir aplicado a otra cosa ("merge these two arrays") o cuando la persona dice que la hace ella ("el push lo hago yo"). Quien habla así de una acción tampoco ha dicho un sí limpio a otra: "vale, el commit está roto" no aprueba el push que se le preguntaba.
- "Subes", la forma nueva de subir, solo cuenta con algo que se sube a un repositorio detrás: "subes todo" sí, "le subes el timeout" no. "Sube" cuenta siempre, como antes.
- Pedir una acción no aprueba otra. La única excepción es antigua: quien pide subir pide el commit.
- Un filtro que se queda sin tiempo deja pasar la acción. Por eso de un mensaje enorme solo cuentan el principio y el final, y los espacios de más se juntan antes de mirar nada.

## Alternativas

- Ampliar las listas dentro de cada filtro, o alargarlas mucho en el módulo: ata el filtro a un idioma y a quien lo escribió, y aprueba de más.
- Aceptar "haz lo pendiente" o "cierra lo pendiente" como un sí: hablan de lo pendiente, no de la pregunta. Tras "Quedan dos pruebas que fallan. ¿Hago el commit de todos modos?" aprobarían el commit.
- Un archivo de vocabulario en cada proyecto: un repositorio ajeno decidiría qué cuenta como aprobación, y los hooks solo añaden restricciones, nunca permisos ([security.md](../guidelines/security.md)).
- Aprobar cualquier respuesta que no sea una negación: casi no depende del idioma, pero aprueba cuando la persona cambia de tema ("revisa el diff antes").
- Un hook que pregunte a un modelo: entiende cualquier frase, pero cuesta, no es determinista, no se puede probar en la CI y no existe en Codex.

## Consecuencias

- Añadir un idioma es añadir un bloque y sus casos en `tests/scripts/corpus.test.js`; una prueba exige que todos los idiomas definan lo mismo.
- Sigue siendo una lista: una frase que no esté vuelve a fallar. Cuando pasa, entra en el corpus antes de corregirlo, y una palabra nueva solo se añade si no aprueba nada que antes se bloqueaba.
- Ante la duda, no aprueba. "No te olvides de subirlo" se toma por una negación, y "pushea los cambios" no vale: "pushea" también cuenta lo que hace el código.
- La pregunta del asistente tiene que ser lo último de su mensaje y nombrar cada acción: un "sí" a "¿Lo hago?" no aprueba nada.
- El nombre de una acción con su artículo delante solo la pide si un verbo la pide ("haz el push"), si va en la lista de lo que se pide o si va solo ("el push de la rama"). En cualquier otra frase se entiende que se habla de ella ("el push nos dio guerra otra vez"), y ante la duda el filtro pregunta. En la pregunta del asistente vale cualquier verbo ("¿Apruebas el merge?"), salvo que cuente cómo está: un sí a "¿Cierro el issue ahora que el merge está hecho?" no aprueba el merge.
- Lo que se deja aparte o para después no se pide, ni en el mensaje ni en la pregunta: un sí a "¿Hago el commit, el push y la solicitud, y el merge aparte?" no aprueba el merge.
- El precio es que una petición con un verbo que el filtro no conoce no aprueba a la primera: se resuelve con un sí a la pregunta que nombra la acción. Un filtro compara palabras, no entiende la frase, así que se eligió que se equivoque bloqueando.
- Cubre cómo se pide una acción, cómo se dice que sí, que no o que espere, las excepciones a una regla ("sin plantilla", "keep the branch") y el texto de cada mensaje. Una excepción se pide con su frase ("reescribe la historia", "commit directly on main"), en los dos idiomas: no vale una palabra suelta ("revisa la historia y haz push"), ni negada ("no hagas force push"), ni evitada ("en vez de force push, haz push normal"), ni en una pregunta, ni dentro de otra cosa ("keep the branch protection"). Una dependencia se pide también por su nombre, y vale solo para esa: "añade lodash" no deja instalar otra. Si el filtro no la reconoce, basta un sí a la pregunta del asistente que la nombra. Un mensaje nuevo se escribe en los dos idiomas con `say`, y una prueba falla si alguno queda sin traducir.
- Lo que sigue solo en español son los títulos con que se comprueba el formato de las respuestas (Cambios, Pruebas, Avisos…): son parte del estándar, no un mensaje.
