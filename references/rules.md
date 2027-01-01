# Reglas y detección

Comunes a todas las acciones de `aps`. Las rutas son relativas a la raíz del plugin: el estándar está en esta carpeta, `references/`, y las plantillas en `assets/templates/`.

## Reglas

1. **Nunca se borra ni se sobrescribe algo que ya existe.** Lo que existe se deja y se dice. `AGENTS.md`, `CLAUDE.md`, `docs/preferences.md`, `.gitignore` y `.editorconfig` existentes solo reciben lo que les falta. Hay cuatro excepciones, siempre dentro del plan que se confirma: las [instrucciones de asistentes que estorban](structure.md#instrucciones-que-estorban), que se corrigen; las **copias de herramientas** que el estándar ya no guarda en el proyecto, como Archify, que `/aps:update` borra al migrar; el **README**, que se propone reorganizar si no sigue el estándar ([files.md](files.md#readme-existente)), y los **documentos fuera de su sitio**, que se proponen mover al que les corresponde ([files.md](files.md#documentos-fuera-de-lugar)).
2. **No se toca el código, no se ejecuta nada del proyecto y no se añaden dependencias.** Ni pruebas, ni instalación de paquetes, ni scripts del proyecto. Tampoco se crean ni se cambian archivos que se ejecutan (`Makefile`, `Taskfile`, `scripts/`, los scripts de `package.json` o de `pyproject.toml`): la tabla de comandos usa los que ya existen o el comando directo de la herramienta (`terraform fmt -recursive`). Lo que falte (un script) se propone en el resumen con su comando.

   Hay una excepción, el **linter y el formateador** que faltan ([structure.md](structure.md#formateador-y-linter)). Si el plan los nombra y la persona responde que sí, se instalan como dependencia de desarrollo, con su configuración. El linter se ejecuta solo para revisar, sin arreglar nada, y sus errores se muestran. El código no se reformatea: eso se ofrece después, en su propio commit.

   Las reglas 1, 2 y 4 no valen para lo que muestra el plan de `/aps:fix`, que corrige tras el sí con las reglas del proyecto ([Reparto](#reparto)).
3. **Se pregunta una sola vez**, con el plan a la vista en el formato de [Mensajes](#mensajes), y se aplica entero.
4. **Sin commits ni push.** Si el repositorio ya tiene commits, lo que escribe un comando va en su rama, creada antes del primer archivo, como cualquier trabajo ([git.md](git.md#ramas)). Se instalan herramientas, pero solo las del plan confirmado, y siempre su última versión publicada ([tools.md](tools.md)).
5. **Nada en el repositorio que no esté en el mapa** de [structure.md](structure.md#mapa-del-repositorio). Las descargas van a la carpeta temporal del sistema y se borran al terminar; si no se pueden borrar, se dice dónde quedaron.
6. **Nada inventado:** los comandos y las reglas que se escriben son los que existen en el proyecto. Lo que no se encuentra queda `Por definir` y se dice.
7. **Nombres e idioma:** como dice [structure.md](structure.md#reglas-comunes); si no hay pistas del idioma del equipo, el de la persona.
8. **Directo:** leer solo lo necesario para decidir, sin repasar archivos dos veces.

## Reparto

Cada comando hace una cosa, y cada punto que no se cumple tiene un solo dueño: el comando que lo arregla.

| Comando | Hace | Límite |
|---|---|---|
| `/aps:init` | Aplica el estándar a un proyecto que no lo tiene | Si ya lo tiene, propone `/aps:update` |
| `/aps:update` | Pone y actualiza lo que trae el estándar | No toca el código ni reescribe el contenido del equipo |
| `/aps:check` | Mide en segundos | No juzga ni cambia nada |
| `/aps:audit` | Juzga con criterio y dice el dueño de cada punto | No cambia nada |
| `/aps:fix` | Corrige lo que es del proyecto, código incluido | No crea partes del estándar, no las actualiza ni migra |
| `/aps:remove` | Retira el estándar o una parte | No borra el contenido del equipo |
| `/aps:prompt` | Redacta el prompt de un pedido, para otra IA o una herramienta de specs | No implementa, no escribe specs ni cambia archivos |

El dueño de cada punto:

| Punto | Dueño |
|---|---|
| Falta una parte del estándar o una herramienta, o su versión es antigua | `/aps:update` |
| Forma y sitio: un documento fuera del mapa, un índice incompleto, un manifiesto de plugin que falta en `release-please-config.json`, el README, el bloque de `AGENTS.md` o una lección sin su formato, líneas que faltan en `.gitignore` | `/aps:update` |
| Ajustes y etiquetas de GitHub | `/aps:update` |
| Un secreto o una configuración escritos en el código, o un archivo subido que se debe ignorar | `/aps:fix` |
| Una instrucción de un asistente que impide cumplir el estándar o contradice otra, y que no es una migración de versión | `/aps:fix` |
| El contrato de la API que falta, y el script que lo genera desde el código | `/aps:fix` |
| Código o pruebas fuera de su ubicación o con otro nombre, código sin su prueba y errores del linter | `/aps:fix` |
| Un documento cuyo contenido no coincide con el proyecto, o una guía o un `AGENTS.md` que pasa de su tamaño | `/aps:fix` |
| Una lección con 3 apariciones sin regla o sin la prueba que nombra, o una regla adoptada sin su lección | `/aps:fix` |
| Renovar un secreto, elegir la licencia, dar un dato `Por definir`, seguir un runbook para verificarlo, completar un issue, decidir si sobra un temporal o una descarga, o aclarar un perfil que no se reconoce | La persona |
| Ramas, commits y tags ya publicados | Nadie: no se reescriben, salvo que la persona lo pida de forma expresa; se cumple de aquí en adelante |

Si un punto encaja en dos filas, se parte en dos. Un documento que falta es de `/aps:update`; lo que dice mal uno que existe, de `/aps:fix`. De un `fix` antiguo sin prueba, el commit no se toca y la prueba que hoy falta es de `/aps:fix`. Solo hay una excepción: si al sacar un secreto del código no existe `.env.example`, `/aps:fix` lo crea con esa variable.

## Flujo

Cómo se usa la skill de principio a fin, para que la persona sepa siempre qué pasa, qué viene después y cómo volver atrás.

- **Un solo permiso, antes de cambiar nada.** Se analiza en silencio, se muestra el plan y se pregunta una vez. Solo se vuelve a preguntar si al aplicar aparece algo que el plan no mostraba y que borra, mueve o publica.
- **Lo que se dio por supuesto, a la vista.** Si la detección duda (el perfil, la rama principal, si un archivo es un borrador), el plan dice qué se supuso y cómo cambiarlo, en lugar de preguntar antes.
- **Progreso mientras se aplica:** una línea por bloque (`Paso 2 de 3: herramientas…`), sin listar cada archivo.
- **Cada paso, comprobado:** al terminar cada bloque, el asistente ejecuta `node <raíz del plugin>/scripts/validate.js todo .` y corrige antes de seguir lo que liste y sea de su comando ([Reparto](#reparto)). Es del plugin, no del proyecto, así que no rompe la regla 2. Además actúan los hooks del plugin (`hooks/hooks.json`), en Claude Code y en Codex, que los carga del plugin después de aprobarlos una vez con `/hooks`. Revisan tanto las ediciones (en Codex, `apply_patch`) como lo que se escribe desde la terminal. En un proyecto con el estándar, siempre interrumpen lo mínimo ([ADR 0021](../docs/adr/0021-menos-interrupciones-sin-bajar-la-guardia.md)). Aplican las reglas de [git.md](git.md): no dejan escribir en una rama permanente ni en una ya integrada, preguntan antes de meter trabajo en una permanente, diálogo al subir y al fusionar, rama según el modo de historial, sin firmas de IA. El nombre de la rama, una rama que sale de otra que no es la principal, un documento `.md` nuevo suelto en la raíz o en el código, un `feat` o un `fix` sin prueba, el asunto del commit, el título y la plantilla de la solicitud y la forma de cada documento llegan al asistente como nota, sin bloquear. Además bloquean el push con cambios sin confirmar en archivos seguidos o con código sin [recibo](#recibo-de-pruebas), y abren un diálogo antes de lo que no se puede deshacer (descartar trabajo, publicar o desplegar; la lista vive en `scripts/lib/flow.js`; con cualquier otra herramienta se decide con [el criterio](process.md#criterio-antes-que-casos-fijos)). La corrección de la CI es el único push sin diálogo, con los límites de [git.md](git.md#publicar). Una dependencia que cambia lo que el proyecto declara y las [preferencias](process.md#preferencias) se aprueban una vez, en el diálogo. Donde `git.md` agrupa lo pequeño ([git.md](git.md#agrupar-lo-pequeño)), no piden subirlo, lo recuerdan al primer pedido y, al empezar la sesión, avisan de una rama del día de otra fecha sin subir. No reescriben las respuestas, tampoco en un comando `/aps:`: lo que falta en el cierre llega con el siguiente mensaje y un "Completado" falso avisa a la persona. Durante un comando `/aps:`, además, van por pasos: en el **plan** solo se lee, hasta que la persona responde que sí; al **aplicar**, no se toca el código, no se ejecuta el proyecto (salvo instalar y revisar con el linter y el formateador del plan) y no se sube nada; en la **lectura** de `/aps:audit` no se cambia nada y, tras el sí, solo se abren los issues que ofreció; otra respuesta al informe cierra el comando. `/aps:prompt` va en **lectura** mientras redacta. No lee ni repite secretos: es una regla, y el filtro solo niega, con el comando abierto, leer los archivos secretos que reconoce. Lo que va dentro del bloque que entrega no cuenta como pregunta, y sin una pregunta pendiente, el mensaje siguiente lo cierra. Tras el sí a `/aps:fix` también se cierra, y siguen las reglas normales del proyecto: rama, prueba y aprobación. Solo se pide algo más si la pregunta de un plan no queda al final, porque sin eso su sí no se puede atar al plan: se escribe solo la pregunta, sin repetir el plan. En el plan y la lectura se puede leer y escribir en la carpeta temporal. Los avisos de la aplicación (una tarea en segundo plano, la CI) no son mensajes de la persona: ni aprueban nada ni reemplazan lo que ella aprobó. Si un hook falla por un error propio, deja seguir y lo anota en la carpeta temporal del sistema (`aps-hooks/errores.log`). En proyectos sin el estándar, fuera de los comandos, no hacen nada.
- **Errores que ayudan:** qué pasó, por qué y cómo arreglarlo, con el comando listo para copiar. Si una parte falla, se sigue con el resto y se dice al final.
- **Siempre se puede deshacer y hay un siguiente paso:** el resumen lo dice como pide [Mensajes](#mensajes).
- **Todo el proyecto o una parte.** Cada comando, salvo `init` y `prompt`, acepta detrás una parte del [registro](parts.md) y actúa solo sobre ella. `prompt` recibe texto libre.
- **Ejecutarlo dos veces es seguro.** Si el proyecto ya tiene el estándar, `init` lo dice y propone `/aps:update` en lugar de rehacerlo. Si una ejecución se cortó a medias, `update` completa lo que falta.
- **Ayuda cuando algo no encaja.** Si el texto del comando no se entiende o falta lo que necesita, se muestran los comandos, cada uno con una frase y un ejemplo, y no se hace nada. Si lo que no encaja es la parte, se listan las partes del [registro](parts.md) y se pregunta cuál.

## Mensajes

Todo lo que la skill responde (planes, resúmenes, el informe de auditoría, avisos y errores) se escribe para alguien que no conoce el estándar y con buen formato:

- Voz y forma, las de [writing.md](../assets/templates/docs/guidelines/writing.md): lenguaje llano, frases y párrafos cortos, listas de una idea por línea, archivos y comandos entre acentos graves, y nada de relleno. Lo que no aporta no sale, como dice su apartado Forma.
- Bloques con un título estándar de una palabra, en negrita y en este orden. Los comandos `/aps:` usan estos: **Documentos**, **Herramientas**, **GitHub**, **Avisos**, **Prioridades**, **Pendiente** y **Siguiente**. Cuando el asistente trabaja en el proyecto, usa los de `writing.md`. En el informe de auditoría, además, el nombre de cada área.
- Tablas solo en el *detalle* y en el informe de auditoría, con títulos de columna de una palabra.
- La primera línea de un cierre empieza por su estado, como dice Respuestas en `writing.md`: el plan, por `Propuesta:`; el resumen, por el que le toque. El informe de auditoría y el de `/aps:check` conservan la suya, y la entrega de `/aps:prompt` es solo el prompt, sin estado ni bloques. El filtro solo exige el estado cuando puede detectar el cierre: un bloque **Cambios**, un plan, un resumen o archivos escritos en el turno.

El plan y el resumen siguen además esta estructura. Los de `/aps:fix` tienen la suya, en su comando: el plan lleva un bloque por área y el resumen sigue `writing.md`.

**Plan:**

1. Una línea: `Propuesta: voy a organizar <proyecto> así:`.
2. Hasta tres bloques, en este orden:
   - **Documentos**, con el total entre paréntesis (`14 nuevos, 2 mejorados, 1 movido`), que cuenta todo lo que aparece en el *detalle*, movimientos incluidos, y dos o tres frases sobre qué se crea, qué se reordena y qué se mueve.
   - **Herramientas**, una por línea: su nombre, una frase sobre para qué sirve, dónde queda (`solo en tu equipo` o `en el proyecto`) y qué se hace con ella (`la instalo`, `la actualizo de la v5.2.0 a la v5.3.3` o `ya la tienes al día`).
   - **GitHub**, con lo que hará por la persona (comprobar cada cambio, publicar versiones, mantener las dependencias) y los ajustes que cambia.
3. **Avisos**, lo que pide atención antes de empezar: valores secretos en el código, archivos que se mueven o reorganizan, lo que se dio por supuesto (como el modo de historial, si la persona no lo eligió), el material visual del README si hay interfaz ("Puedes añadir un GIF, un carrusel o capturas: dime cuál y dame los archivos, o nada"), los permisos que se pedirán (`.claude/`, `.agents/` y la carpeta personal de skills) y, si faltan las preferencias de respuesta en las instrucciones personales, que se pueden crear ([process.md](process.md#preferencias)).
4. Una línea con lo que no se hace: `No toco tu código, no ejecuto nada y no hago commits.` Si el plan instala un linter: `No toco tu código ni hago commits; del proyecto solo ejecuto el linter, para ver qué falla.`
5. La pregunta: `¿Lo aplico? Responde sí, no o qué quieres cambiar. Si quieres ver la lista completa de archivos, escribe detalle.`

**Detalle:** si la persona escribe *detalle*, se muestra cada archivo con su acción (se crea, se completa, se mueve, se reorganiza, ya existe) y cada herramienta con su versión, licencia y qué envía fuera. Después se vuelve a preguntar.

**Resumen:**

1. Una línea con el estado y el resultado: `Completado: organicé <proyecto>.`, o el estado que toque y qué quedó a medias.
2. Los mismos bloques, en pasado (`Creé 14 documentos…`).
3. **Pendiente**: lo que falló con su comando para reintentarlo, lo que falta en el proyecto (scripts, errores que encontró el linter) con su comando, los ajustes de GitHub que no se pudieron aplicar (sin permiso de administración) y lo que quedó `Por definir`.
4. La línea `No hice commits: revisa los cambios con git status, o retíralos con /aps:remove.`
5. **Siguiente**: una sola recomendación.

## Recibo de pruebas

Un commit con código se sube con la prueba de que las pruebas se ejecutaron con ese mismo código (RDD, *Receipt-Driven Development*).

- **El recibo:** al terminar bien un comando de la fila **Probar** (o `Test`) de la tabla de comandos de `AGENTS.md`, el filtro guarda en la carpeta temporal del sistema (`aps-hooks/recibos/`) el hash SHA-256 del código del proyecto y qué comandos pasaron. El hash cubre los archivos de código y los manifiestos, con los saltos de línea normalizados, y da lo mismo en Windows, macOS y Linux.
- **La exigencia:** antes de un commit con algún archivo de código, el filtro comprueba que cada comando de **Probar** tiene recibo con el hash de ahora. Si falta, bloquea y dice cuáles ejecutar. Un commit solo de documentos no lo pide, sea cual sea su nivel de ODD, y sin una fila **Probar** con comando no se exige nada. Si la tabla de comandos, que solo se reconoce en español o inglés, no tiene ninguna fila de pruebas que el filtro reconozca, el commit pasa con una nota: el asistente las ejecuta por su cuenta.
- **Cómo se sabe que terminó bien:** en Claude Code, `PostToolUse` solo se dispara si el comando terminó bien; un fallo llega como `PostToolUseFailure` con `Exit code N` y no deja recibo. Unas pruebas lanzadas en segundo plano tampoco lo dejan, porque al anotarlo aún no han terminado. Si no caben en primer plano, `scripts/test-receipt.js` del plugin, lanzado desde la raíz del proyecto, ejecuta él la fila **Probar** y anota el recibo solo si todo sale con 0 y el código no cambió mientras corría; no recibe órdenes, y el mensaje del bloqueo da la suya. En Codex, medido con la 0.172.0, `PostToolUse` también se dispara con una salida distinta de cero y `tool_response` es solo la salida como texto, sin código: un comando que sale con 3 llega como texto vacío. El filtro lee un código si algún día viene (un campo numérico o el texto `Exit code N`) y, si no, acepta el recibo. Allí el recibo prueba que las pruebas se ejecutaron, no que pasaron.
- **La excepción:** con las dependencias sin instalar o con pruebas que no se pueden ejecutar en esa máquina, la persona decide ([Saltar una regla](#saltar-una-regla)).

## Saltar una regla

Un filtro no lee frases: la regla bloquea. Si la persona quiere saltarla, el asistente repite la orden terminada en `# aps:exception` y ella decide en el diálogo de permiso, con la regla a la vista. Al escribir un archivo, el diálogo aparece directamente. Tras un rechazo no se reintenta ni se rodea ([git.md](git.md#publicar)).

Una dependencia se pregunta solo si cambia lo que el proyecto declara (no una instalación global, un ensayo, una sin guardar ni las herramientas del propio gestor), una sola vez: el diálogo es la aprobación y no se pide antes en el chat. Un valor secreto en un archivo que Git sube no tiene excepción. Sin diálogo (Codex, o con los permisos saltados) no se salta: la persona lo hace por su cuenta.
- **Límites:** detecta un olvido o un cambio accidental, no un engaño deliberado, porque el asistente puede escribir en la carpeta temporal. El recibo vale 12 horas mientras el código no cambie, así que unas pruebas lentas se ejecutan una vez por cambio.

## Detectar

Leer, sin ejecutar nada: los manifiestos (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj`, `composer.json`, `Gemfile`), los manifiestos de plugin (`.claude-plugin/`, `.codex-plugin/`) y `skills/<nombre>/SKILL.md`, la estructura de carpetas, los documentos existentes, el remoto (`git remote -v`), la rama principal y los últimos 20 commits.

| Rasgo | Señal |
|---|---|
| Perfil | "Cómo se elige el perfil" de [structure.md](structure.md); en un monorepo, uno por paquete |
| Plugin | `.claude-plugin/`, `.codex-plugin/`, `skills/<nombre>/SKILL.md` o un plugin propio en `.agents/plugins/marketplace.json`, por paquete en un monorepo; las skills copiadas en `.claude/skills/` o `.agents/skills/` no cuentan. Sus `scripts/` y `hooks/` son parte del producto y cuentan como Código |
| API | Rutas HTTP declaradas con un framework |
| Interfaz | Código que corre en el navegador, en móvil o en escritorio |
| Base | Migraciones, modelos de un ORM o un cliente de base de datos |
| Despliegue | `Dockerfile`, `compose.yaml`, un flujo de despliegue o un script de despliegue |
| Secretos | Variables de entorno leídas en el código, y **valores escritos en el código** que parecen configuración o secretos (cadenas de conexión, claves, tokens, URLs con credenciales). Estos se listan en el resumen para moverlos a variables de entorno; el código no se cambia |
| GitHub | El remoto apunta a `github.com`. La rama principal es la de GitHub (`gh repo view --json defaultBranchRef`) o la del remoto (`git symbolic-ref refs/remotes/origin/HEAD`), nunca la rama actual. Con otras ramas permanentes (entornos, versiones, integración), se deduce su papel ([git.md](git.md#modelo-de-ramas)) |
| Público | El repositorio es público en GitHub (`gh repo view --json visibility`) |
| Equipo | Más de una persona en el historial de commits |
| Preferencias | El apartado "Preferencias" de `~/.claude/CLAUDE.md` y `~/.codex/AGENTS.md` ([process.md](process.md#preferencias)) |
| Producción | Un despliegue a un entorno de producción, o la persona lo dice |
| Código | Código propio de la aplicación, la API, la librería o la interfaz (`src/`, `app/` o su equivalente). No cuentan los scripts de comprobación, la configuración ni la documentación |
| Módulos | Ese código, en un lenguaje que analiza Archify (TypeScript, JavaScript, Python, Java, Go, Rust, C, C++), repartido en módulos que se importan entre sí |
