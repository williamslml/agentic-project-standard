# Código

Las reglas de código de este proyecto. Mandan sobre las preferencias de cualquier persona o asistente.

## Nombres

- Identificadores de Terraform en inglés y `snake_case`; el recurso principal de un módulo se llama `this` (`aws_s3_bucket.this`).
- Nombres de recursos en AWS con el patrón `<uso>-<entorno>-ejemplo` (`assets-staging-ejemplo`).
- Formato con `terraform fmt` (`make format`).

## Errores

<!-- Cómo se lanzan, se propagan y se muestran los errores. Un ejemplo de qué sí y qué no. -->
Por definir.

## Prohibido

<!-- Lo que no se hace en este proyecto, con el motivo. -->
- Usar el estado de otro entorno (`terraform_remote_state` entre `envs/`): cada entorno es independiente.
- Copiar recursos entre entornos: lo que se repite va a un módulo de `modules/`.
