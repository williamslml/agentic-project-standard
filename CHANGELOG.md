# Changelog

## [0.4.0](https://github.com/williamslml/agentic-project-standard/compare/v0.3.2...v0.4.0) (2027-01-01)


### ⚠ BREAKING CHANGES

* se quita el comando /aps:squash y las comprobaciones de forma de la respuesta y del README.

### Added

* agrupar los cambios pequeños y quitar lo que sobraba ([c90ee49](https://github.com/williamslml/agentic-project-standard/commit/c90ee49d046468e5179347aebfecc9d66d20727c))
* borrar solas las ramas de los agentes ya integradas ([8afaaf5](https://github.com/williamslml/agentic-project-standard/commit/8afaaf5fa9eeea7e4427944ba902004b662d8caf))
* **hooks:** avisar en vez de preguntar cuando no hay nada que decidir ([077698e](https://github.com/williamslml/agentic-project-standard/commit/077698e4df288089044e06c90f1c015793de90d7))
* perfil Plugin / Skill ([4e076bd](https://github.com/williamslml/agentic-project-standard/commit/4e076bd1fd42b193c5e38207fa7f9d2b7d205070))
* **standard:** poner el estándar al día sin comando ni preguntas ([b023e65](https://github.com/williamslml/agentic-project-standard/commit/b023e65364fe0fc43107c4d6dea955771cf32e98))


### Fixed

* **hooks:** filtrar desde cualquier carpeta y no bloquear sin motivo ([86883a4](https://github.com/williamslml/agentic-project-standard/commit/86883a4cf1ce027353064c4bf4fcb5da0c6353c0))

## [0.3.2](https://github.com/williamslml/agentic-project-standard/compare/v0.3.1...v0.3.2) (2026-12-31)


### Added

* **standard:** corregir las instrucciones de agentes que estorban ([00d8f6c](https://github.com/williamslml/agentic-project-standard/commit/00d8f6c7289835e6739139131ecc798a68d82cfd))
* **standard:** fusionar varias solicitudes con una confirmación ([22dea62](https://github.com/williamslml/agentic-project-standard/commit/22dea628e33a702e23d2a8bc6979e3c8993ed684))
* **standard:** no ejecutar evals ni CI para descubrir errores ([4218150](https://github.com/williamslml/agentic-project-standard/commit/4218150a3709097aecc65fec7c1e03573f6e4b17))
* **standard:** proteger las ramas permanentes de cada proyecto ([f085368](https://github.com/williamslml/agentic-project-standard/commit/f0853688f5ce2c7ea5096c8f912ef440641fbe42))
* **standard:** trabajar sin repetir respuestas ni perder el hilo ([3a8c4ce](https://github.com/williamslml/agentic-project-standard/commit/3a8c4ce4434341c2e80707f42ea454f86d86ab85))
* **standard:** unificar commits pequeños sin subir con /aps:squash ([84c38d5](https://github.com/williamslml/agentic-project-standard/commit/84c38d58b7e44c3d92e72235a0da5f60e2538603))


### Fixed

* **examples:** arrancar el servidor de node-api en Windows ([d504195](https://github.com/williamslml/agentic-project-standard/commit/d504195b9fc4d9b98ea279c6020b9762fbff618b))
* **hooks:** reconocer el recibo de pruebas por un enlace ([ac1f376](https://github.com/williamslml/agentic-project-standard/commit/ac1f37638177c411b98cbc7925bfcdd136f434fe))

## [0.3.1](https://github.com/williamslml/agentic-project-standard/compare/v0.3.0...v0.3.1) (2026-12-30)


### Added

* **hooks:** empezar cada cierre de un trabajo por su estado ([ea331eb](https://github.com/williamslml/agentic-project-standard/commit/ea331eb32b94b5c2da66f83b1a9801d00a0e523a))
* **prompt:** sumar a sesiones y separar tareas y fases ([2904fb9](https://github.com/williamslml/agentic-project-standard/commit/2904fb97b84339446c4b9b68a6e318a3c31ccc3e))
* **standard:** añadir /aps:prompt y no escribir apartados vacíos ([429eeb5](https://github.com/williamslml/agentic-project-standard/commit/429eeb56a151024ab70bc8aa8e85d13d445ca831))
* **standard:** decidir con criterio antes que con casos fijos ([629dc11](https://github.com/williamslml/agentic-project-standard/commit/629dc11fe79e7d73d3ff070c8f135916125d8b7e))
* **standard:** interrumpir menos y proteger lo que se publica ([1a3d268](https://github.com/williamslml/agentic-project-standard/commit/1a3d268733a6963d6d9ee966e9f700e344423f14))

## [0.3.0](https://github.com/williamslml/agentic-project-standard/compare/v0.2.1...v0.3.0) (2026-12-28)


### ⚠ BREAKING CHANGES

* **hooks:** las frases ya no aprueban subidas ni levantan reglas; la persona confirma en el diálogo de permisos (ADR 0019).

### Added

* **hooks:** aprobar en el diálogo de permisos en lugar de con frases ([e8531d7](https://github.com/williamslml/agentic-project-standard/commit/e8531d7c15d34005f9621a7bc5f390cf7b71097c))

## [0.2.1](https://github.com/williamslml/agentic-project-standard/compare/v0.2.0...v0.2.1) (2026-12-27)


### Added

* **skills:** corregir con /aps:fix lo que marca la auditoría ([9520310](https://github.com/williamslml/agentic-project-standard/commit/95203105246d9f8efc66e2cc113286789e4fac6a))

## [0.2.0](https://github.com/williamslml/agentic-project-standard/compare/v0.1.16...v0.2.0) (2026-12-27)


### ⚠ BREAKING CHANGES

* **skills:** /aps:add deja de existir. Usa /aps:update con el documento, como /aps:update deploy.

### Added

* **skills:** actuar sobre una parte del estándar en cada comando ([9dcad29](https://github.com/williamslml/agentic-project-standard/commit/9dcad296bbab36521a5d0ca029f38b96aa222443)), refs [#99](https://github.com/williamslml/agentic-project-standard/issues/99)
* **skills:** retirar /aps:add, que ya hace /aps:update ([a665381](https://github.com/williamslml/agentic-project-standard/commit/a66538193dd10821e76d343888e53358eb1c66e8)), refs [#100](https://github.com/williamslml/agentic-project-standard/issues/100)


### Fixed

* **standard:** avisar de los enlaces que el validador no comprueba ([f967fb0](https://github.com/williamslml/agentic-project-standard/commit/f967fb078b39a40d24c8eea22bfb05e34081b681))

## [0.1.16](https://github.com/williamslml/agentic-project-standard/compare/v0.1.15...v0.1.16) (2026-12-27)


### Fixed

* **hooks:** reconocer órdenes de Git poco comunes y afinar el sí ([ae93e63](https://github.com/williamslml/agentic-project-standard/commit/ae93e632c63f09a02d26512ac305bf7f87035b00)), refs [#96](https://github.com/williamslml/agentic-project-standard/issues/96)

## [0.1.15](https://github.com/williamslml/agentic-project-standard/compare/v0.1.14...v0.1.15) (2026-12-26)


### Fixed

* **hooks:** aprobar cada orden de una línea y medir todos los asuntos ([f986294](https://github.com/williamslml/agentic-project-standard/commit/f9862948accef98184a35b94e6252aa71a19a092))

## [0.1.14](https://github.com/williamslml/agentic-project-standard/compare/v0.1.13...v0.1.14) (2026-12-26)


### Fixed

* **hooks:** aprobar solo lo que se pide y hablar en el idioma de la persona ([b9a06ce](https://github.com/williamslml/agentic-project-standard/commit/b9a06cee24859eb615174ae423f1bf2d4c7ce1e3))
* **hooks:** no confundir listar las ramas con crear una ([003925d](https://github.com/williamslml/agentic-project-standard/commit/003925db247f913ede94ab3f2562fe32e56f70ba))

## [0.1.13](https://github.com/williamslml/agentic-project-standard/compare/v0.1.12...v0.1.13) (2026-12-26)


### Fixed

* **hooks:** decidir al momento con mensajes enormes y recuperar formas de pedir ([3f25c53](https://github.com/williamslml/agentic-project-standard/commit/3f25c53e01a99ebed3f4ce39052d03c22b648930))
* **hooks:** entender cómo se pide y se aprueba sin aprobar de más ([a20b925](https://github.com/williamslml/agentic-project-standard/commit/a20b92574400788c815c92e4b0a24eb43cce8ace))

## [0.1.12](https://github.com/williamslml/agentic-project-standard/compare/v0.1.11...v0.1.12) (2026-12-26)


### Fixed

* **hooks:** arrancar los hooks sin depender de que la terminal expanda la ruta ([47dae80](https://github.com/williamslml/agentic-project-standard/commit/47dae80c1f44c4e980fb5f023475cac074e012ef))

## [0.1.11](https://github.com/williamslml/agentic-project-standard/compare/v0.1.10...v0.1.11) (2026-12-23)


### Fixed

* **hooks:** aceptar los casos de eval en tests/evals ([6c2b276](https://github.com/williamslml/agentic-project-standard/commit/6c2b2761abe3936927d16794ea7800913fddb2c9))

## [0.1.10](https://github.com/williamslml/agentic-project-standard/compare/v0.1.9...v0.1.10) (2026-12-23)


### Added

* **standard:** cada lección enlaza la prueba que impide que el error vuelva ([aa8a81d](https://github.com/williamslml/agentic-project-standard/commit/aa8a81d865e5d1accd9a39c23d7653b809616fc0))

## [0.1.9](https://github.com/williamslml/agentic-project-standard/compare/v0.1.8...v0.1.9) (2026-12-18)


### Fixed

* **hooks:** que un aviso de la aplicación no apruebe nada ni borre la aprobación ([6afa49c](https://github.com/williamslml/agentic-project-standard/commit/6afa49c52c902c6f1f5da33e629c79be6e14b45e))

## [0.1.8](https://github.com/williamslml/agentic-project-standard/compare/v0.1.7...v0.1.8) (2026-12-18)


### Added

* **hooks:** avisar de las lecturas costosas que el mapa de lectura no nombra ([3d8957d](https://github.com/williamslml/agentic-project-standard/commit/3d8957d95adeb19b09ebe1cff4ae20ba055f7bb6))
* **hooks:** corpus de comandos, registros locales y modelo de amenazas ([ca1daec](https://github.com/williamslml/agentic-project-standard/commit/ca1daec61ce51d1ad1da398d61f5a50976d16dd6))
* **hooks:** pedir el recibo de las pruebas antes de un commit con código ([3447c8d](https://github.com/williamslml/agentic-project-standard/commit/3447c8d2b28ff14bdf676d8809ab131b68dcb21a))
* **standard:** ceremonia según el riesgo, prueba con cada cambio y evaluar antes de descartar ([a129d57](https://github.com/williamslml/agentic-project-standard/commit/a129d57f0433a63ac99097dc46c13b1970f5f1f2))
* **standard:** preferencias de respuesta de conjunto cerrado: detalle e idioma ([9d95b17](https://github.com/williamslml/agentic-project-standard/commit/9d95b175551289958f592bdd46422f144a993d35))
* **structure:** .gitignore por lenguaje con su comprobación y criterio de skills versionadas ([e2e5f40](https://github.com/williamslml/agentic-project-standard/commit/e2e5f40c1ba51d149134e7441ab17493b77b616b))


### Fixed

* **examples:** completar el .gitignore de los ejemplos con el bloque común ([c3be19d](https://github.com/williamslml/agentic-project-standard/commit/c3be19d51cdac356d8506a6235391564a083d999))
* **hooks:** no tomar una negación como aprobación del commit o del push ([895dabc](https://github.com/williamslml/agentic-project-standard/commit/895dabcb3c6b29f2e4653d8155005328cf49f997))

## [0.1.7](https://github.com/williamslml/agentic-project-standard/compare/v0.1.6...v0.1.7) (2026-12-16)


### Fixed

* **scripts:** el aviso de la CI reconoce plazos con número ([01e08dd](https://github.com/williamslml/agentic-project-standard/commit/01e08dd6298016a9ca529a3be075f4ecf59f5b4e))

## [0.1.6](https://github.com/williamslml/agentic-project-standard/compare/v0.1.5...v0.1.6) (2026-12-16)


### Added

* **standard:** guía de uso, imágenes en el README y linter ([2d09d76](https://github.com/williamslml/agentic-project-standard/commit/2d09d76c675116f27315e301482207bdb76814b5))

## [0.1.5](https://github.com/williamslml/agentic-project-standard/compare/v0.1.4...v0.1.5) (2026-12-16)


### Added

* **standard:** esperar la CI y avisar antes de preguntar el merge ([2c6f809](https://github.com/williamslml/agentic-project-standard/commit/2c6f8094be5c8c228b9778a607fc8d8a4473b614))

## [0.1.4](https://github.com/williamslml/agentic-project-standard/compare/v0.1.3...v0.1.4) (2026-12-16)


### Added

* **standard:** instalar linter y preparar la solicitud de versión ([d2f0980](https://github.com/williamslml/agentic-project-standard/commit/d2f09805011a08c86f59708b3984b80c035781f5))

## [0.1.3](https://github.com/williamslml/agentic-project-standard/compare/v0.1.2...v0.1.3) (2026-12-11)


### Added

* **standard:** preferencias, metodología troncal y filtros completos ([b1d5154](https://github.com/williamslml/agentic-project-standard/commit/b1d5154cb7efc4f1e2e2c5db11367eff1a856e9f))

## [0.1.2](https://github.com/williamslml/agentic-project-standard/compare/v0.1.1...v0.1.2) (2026-12-11)


### Fixed

* **scripts:** push --dry-run y textos con commit ya no bloquean ([22ca76d](https://github.com/williamslml/agentic-project-standard/commit/22ca76d8d7fe7f5cb7a4f0db1a6ded4fad2edabb))

## [0.1.1](https://github.com/williamslml/agentic-project-standard/compare/v0.1.0...v0.1.1) (2026-12-11)


### Added

* **audit:** revisar una sola parte del estándar ([dc43692](https://github.com/williamslml/agentic-project-standard/commit/dc43692fdfc0f12b49afc8e2d544a41b04363a5e))
* **scripts:** filtros que comprueban cada paso del estándar ([6145de1](https://github.com/williamslml/agentic-project-standard/commit/6145de152f37e85b0e0bebcca077f1fde586ef0f))
* **standard:** filtros por pasos, guías nuevas y comando /aps:check ([62eb71b](https://github.com/williamslml/agentic-project-standard/commit/62eb71b5c30b1b0f1be2389fd6f49256fd6e94df))


### Fixed

* **init:** corregir el plan, el README y la instalación de Archify ([86891e3](https://github.com/williamslml/agentic-project-standard/commit/86891e3108df4a66f05cad8b4c77fd449f521e0f))

## [0.1.0](https://github.com/williamslml/agentic-project-standard/releases/tag/v0.1.0) (2026-12-10)


### Added

* estándar de organización de proyectos para asistentes de IA: plugin `aps` para Claude Code y Codex con los comandos `init`, `update`, `add`, `audit` y `remove`, el estándar en `references/` con su traducción al inglés en `references/en/`, las plantillas en `assets/templates/` y un ejemplo por perfil en `examples/`
