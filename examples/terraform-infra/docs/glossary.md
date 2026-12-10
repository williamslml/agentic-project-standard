# Glosario

Los términos del negocio y cómo se llaman en el código. Si un término aparece aquí, se usa siempre con este nombre.

<!-- Una fila por término, en orden alfabético. "Código" es el nombre exacto en el código (clase, tabla, campo). -->

| Término | Significado | Código |
|---|---|---|
| Assets | Bucket con los archivos de la aplicación en cada entorno | `module "assets"` |
| Bucket | Bucket S3 con versionado, reutilizable por cualquier entorno | `modules/bucket` |
| Entorno | Una instancia separada de la infraestructura, con su propio estado | `envs/<entorno>` (`staging`, `prod`) |
| Estado | Registro de Terraform de lo que existe en AWS, uno por entorno | `backend "s3"`, `<entorno>/terraform.tfstate` |
