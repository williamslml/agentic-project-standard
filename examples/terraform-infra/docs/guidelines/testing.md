# Pruebas

Qué se prueba en este proyecto y cómo.

## Qué se prueba

<!-- Qué lleva prueba siempre (lógica de negocio, rutas de la API) y qué no (código generado, configuración). -->
Por definir.

## Tipos

| Tipo | Carpeta | Herramienta |
|---|---|---|
| Formato | Todo el repositorio | `terraform fmt -check -recursive` |
| Validación | `envs/<entorno>/` | `terraform validate` |

## Reglas

- Cada cambio lleva su prueba, y cada error corregido una prueba que lo reproduce.
- Una prueba por comportamiento, con un nombre que lo describa.
- Sin red real ni servicios externos en las unitarias.
- Comando: `terraform -chdir=envs/<entorno> validate`.
