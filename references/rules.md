# Reglas y detección

Comunes a todas las acciones de `aps`. Las rutas son relativas a la raíz del plugin: el estándar está en esta carpeta, `references/`, y las plantillas en `assets/templates/`.

## Reglas

1. **Nunca se borra ni se sobrescribe algo que ya existe.** Lo que existe se deja y se dice. `AGENTS.md`, `CLAUDE.md`, `.gitignore` y `.editorconfig` existentes solo reciben lo que les falta. Hay dos excepciones, siempre dentro del plan que se confirma: el **README**, que se propone reorganizar si no sigue el estándar ([files.md](files.md#readme-existente)), y los **documentos fuera de su sitio**, que se proponen mover al que les corresponde ([files.md](files.md#documentos-fuera-de-lugar)).
2. **No se toca el código, no se ejecuta nada del proyecto y no se añaden dependencias.** Ni pruebas, ni instalación de paquetes, ni scripts del proyecto. Tampoco se crean ni se cambian archivos que se ejecutan (`Makefile`, `Taskfile`, `scripts/`, los scripts de `package.json` o de `pyproject.toml`): la tabla de comandos usa los que ya existen o el comando directo de la herramienta (`terraform fmt -recursive`). Lo que falte (un linter, un script) se propone en el resumen con su comando.
3. **Se pregunta una sola vez**, con el plan a la vista en el formato de [Mensajes](#mensajes), y se aplica entero.
4. **Sin commits ni push.** Se instalan herramientas, pero solo las del plan confirmado, y siempre su última versión publicada ([tools.md](tools.md)).
5. **Nada en el repositorio que no esté en el mapa** de [structure.md](structure.md#mapa-del-repositorio). Las descargas van a la carpeta temporal del sistema y se borran al terminar; si no se pueden borrar, se dice dónde quedaron.
6. **Nada inventado:** los comandos y las reglas que se escriben son los que existen en el proyecto. Lo que no se encuentra queda `Por definir` y se dice.
7. **Nombres en inglés estándar;** el contenido en el idioma del equipo (si no hay pistas, el de la persona).
8. **Directo:** leer solo lo necesario para decidir, sin repasar archivos dos veces.

## Flujo

Cómo se usa la skill de principio a fin, para que la persona sepa siempre qué pasa, qué viene después y cómo volver atrás.

- **Un solo permiso, antes de cambiar nada.** Se analiza en silencio, se muestra el plan y se pregunta una vez. Solo se vuelve a preguntar si al aplicar aparece algo que el plan no mostraba y que borra, mueve o publica.
- **Lo que se dio por supuesto, a la vista.** Si la detección duda (el perfil, la rama principal, si un archivo es un borrador), el plan dice qué se supuso y cómo cambiarlo, en lugar de preguntar antes.
- **Progreso mientras se aplica:** una línea por bloque (`Paso 2 de 3: herramientas…`), sin listar cada archivo.
- **Cada paso, comprobado:** al terminar cada bloque, el asistente ejecuta `node <raíz del plugin>/scripts/validate.js todo .` y corrige lo que liste antes de seguir. Es del plugin, no del proyecto, así que no rompe la regla 2. En Claude Code, además, actúan los hooks del plugin (`hooks/hooks.json`). En un proyecto con el estándar, siempre: validan cada documento que rige el estándar al escribirlo, avisan si Git lo ignoraría, no dejan crear documentos sueltos en la raíz y aplican las reglas de [git.md](git.md) (aprobación, rama, formato del commit y sin firmas de IA). Mientras se ejecuta un comando `/aps:`, además, bloquean tocar código, ejecutar el proyecto y subir nada, y revisan el formato de cada mensaje. En proyectos sin el estándar, fuera de los comandos, no hacen nada. Codex no carga esos hooks, así que allí la comprobación por paso es la única red.
- **Errores que ayudan:** qué pasó, por qué y cómo arreglarlo, con el comando listo para copiar. Si una parte falla, se sigue con el resto y se dice al final.
- **Siempre se puede deshacer:** como no se hacen commits, el resumen recuerda que `git status` muestra cada cambio y que `/aps:remove` (`$aps:remove` en Codex) retira el estándar.
- **Un siguiente paso:** el resumen termina con el bloque **Siguiente**, una sola recomendación concreta, como revisar los cambios y hacer el commit, o ejecutar `/aps:audit`.
- **Ejecutarlo dos veces es seguro.** Si el proyecto ya tiene el estándar, `init` lo dice y propone `/aps:update` en lugar de rehacerlo. Si una ejecución se cortó a medias, `update` completa lo que falta.
- **Ayuda cuando algo no encaja.** Si el texto del comando no se entiende o falta lo que necesita, se muestran los cinco comandos, cada uno con una frase y un ejemplo, y no se hace nada.

## Mensajes

Todo lo que la skill responde (planes, resúmenes, el informe de auditoría, avisos y errores) se escribe para alguien que no conoce el estándar y con buen formato:

- Lenguaje llano, sin términos técnicos sin explicar.
- Bloques cortos con un título estándar de una palabra, en negrita y en este orden, solo los que tengan algo: **Documentos**, **Herramientas**, **GitHub**, **Avisos**, **Prioridades**, **Pendiente** y **Siguiente**. En el informe de auditoría, además, el nombre de cada área.
- Listas de una idea por línea; ningún párrafo de más de tres líneas.
- Nombres de archivos, carpetas y comandos entre acentos graves (`` `docs/` ``); los comandos que la persona debe ejecutar, en su propio bloque de código.
- Una línea en blanco entre bloques y nada de relleno: ni saludos ni repetir lo que ya se dijo.
- Tablas solo en el *detalle* y en el informe de auditoría, con títulos de columna de una palabra.

El plan y el resumen siguen además esta estructura:

**Plan:**

1. Una línea: `Voy a organizar <proyecto> así:`.
2. Hasta tres bloques, solo los que tengan algo, en este orden:
   - **Documentos**, con el total entre paréntesis (`14 nuevos, 2 mejorados, 1 movido`), que cuenta todo lo que aparece en el *detalle*, movimientos incluidos, y dos o tres frases sobre qué se crea, qué se reordena y qué se mueve.
   - **Herramientas**, una por línea: su nombre, una frase sobre para qué sirve, dónde queda (`solo en tu equipo` o `en el proyecto`) y qué se hace con ella (`la instalo`, `la actualizo de la v5.2.0 a la v5.3.3` o `ya la tienes al día`).
   - **GitHub**, con lo que hará por la persona (comprobar cada cambio, publicar versiones, mantener las dependencias) y los ajustes que cambia.
3. **Avisos**, lo que pide atención antes de empezar: valores secretos en el código, archivos que se mueven o reorganizan, lo que se dio por supuesto y los permisos que se pedirán.
4. Una línea con lo que no se hace: `No toco tu código, no ejecuto nada y no hago commits.`
5. La pregunta: `¿Lo aplico? Responde sí, no o qué quieres cambiar. Si quieres ver la lista completa de archivos, escribe detalle.`

**Detalle:** si la persona escribe *detalle*, se muestra cada archivo con su acción (se crea, se completa, se mueve, se reorganiza, ya existe) y cada herramienta con su versión, licencia y qué envía fuera. Después se vuelve a preguntar.

**Resumen:** una línea con el resultado (`Organicé <proyecto>.` o qué quedó a medias), los mismos bloques en pasado (`Creé 14 documentos…`) y **Pendiente**: lo que falló con su comando para reintentarlo, lo que falta en el proyecto con su comando, los ajustes que activa la persona y lo que quedó `Por definir`. Después, `No hice commits: revisa los cambios con git status, o retíralos con /aps:remove.` y, al final, **Siguiente**: una sola recomendación.

## Detectar

Leer, sin ejecutar nada: los manifiestos (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj`, `composer.json`, `Gemfile`), la estructura de carpetas, los documentos existentes, el remoto (`git remote -v`), la rama principal y los últimos 20 commits.

| Rasgo | Señal |
|---|---|
| Perfil | "Cómo se elige el perfil" de [structure.md](structure.md); en un monorepo, uno por paquete |
| API | Rutas HTTP declaradas con un framework |
| Interfaz | Código que corre en el navegador, en móvil o en escritorio |
| Base | Migraciones, modelos de un ORM o un cliente de base de datos |
| Despliegue | `Dockerfile`, `compose.yaml`, un flujo de despliegue o un script de despliegue |
| Secretos | Variables de entorno leídas en el código, y **valores escritos en el código** que parecen configuración o secretos (cadenas de conexión, claves, tokens, URLs con credenciales). Estos se listan en el resumen para moverlos a variables de entorno; el código no se cambia |
| GitHub | El remoto apunta a `github.com`. La rama principal es la de GitHub (`gh repo view --json defaultBranchRef`) o la del remoto (`git symbolic-ref refs/remotes/origin/HEAD`), nunca la rama actual |
| Público | El repositorio es público en GitHub (`gh repo view --json visibility`) |
| Equipo | Más de una persona en el historial de commits |
| Producción | Un despliegue a un entorno de producción, o la persona lo dice |
| Código | Código propio de la aplicación, la API, la librería o la interfaz (`src/`, `app/` o su equivalente). No cuentan los scripts de comprobación, la configuración ni la documentación |
| Módulos | Ese código, en un lenguaje que analiza Archify (TypeScript, JavaScript, Python, Java, Go, Rust, C, C++), repartido en módulos que se importan entre sí |
