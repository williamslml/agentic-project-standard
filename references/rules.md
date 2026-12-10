# Reglas y detección

Comunes a todas las acciones de `aps`. Las rutas son relativas a la raíz del plugin: el estándar está en esta carpeta, `references/`, y las plantillas en `assets/templates/`.

## Reglas

1. **Nunca se borra ni se sobrescribe algo que ya existe.** Lo que existe se deja y se dice. `AGENTS.md`, `CLAUDE.md`, `.gitignore` y `.editorconfig` existentes solo reciben lo que les falta. Hay dos excepciones, siempre dentro del plan que se confirma: el **README**, que se propone reorganizar si no sigue el estándar ([files.md](files.md#readme-existente)), y los **documentos fuera de su sitio**, que se proponen mover al que les corresponde ([files.md](files.md#documentos-fuera-de-lugar)).
2. **No se toca el código, no se ejecuta nada del proyecto y no se añaden dependencias.** Ni pruebas, ni instalación de paquetes, ni scripts del proyecto. Tampoco se crean ni se cambian archivos que se ejecutan (`Makefile`, `Taskfile`, `scripts/`, los scripts de `package.json` o de `pyproject.toml`): la tabla de comandos usa los que ya existen o el comando directo de la herramienta (`terraform fmt -recursive`). Lo que falte (un linter, un script) se propone en el resumen con su comando.
3. **Se pregunta una sola vez**, con el plan completo a la vista, y se aplica entero.
4. **Sin commits ni push.** Se instalan herramientas, pero solo las del plan confirmado, y siempre su última versión publicada ([tools.md](tools.md)).
5. **Nada en el repositorio que no esté en el mapa** de [structure.md](structure.md#mapa-del-repositorio). Las descargas van a la carpeta temporal del sistema y se borran al terminar; si no se pueden borrar, se dice dónde quedaron.
6. **Nada inventado:** los comandos y las reglas que se escriben son los que existen en el proyecto. Lo que no se encuentra queda `Por definir` y se dice.
7. **Nombres en inglés estándar;** el contenido en el idioma del equipo (si no hay pistas, el de la persona).
8. **Directo:** leer solo lo necesario para decidir, sin repasar archivos dos veces.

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
