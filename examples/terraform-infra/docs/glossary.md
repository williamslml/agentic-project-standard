# Glosario

Los términos del negocio y cómo se llaman en el código. Si un término aparece aquí, se usa siempre con este nombre.

<!-- Una fila por término, en orden alfabético. "Código" es el nombre exacto en el código (clase, tabla, campo). -->

| Término | Significado | Código |
|---|---|---|
| Entorno | Copia independiente de la infraestructura, con su propio estado | `envs/staging`, `envs/prod` |
| Estado | Registro de Terraform de lo que existe en AWS, guardado en S3 | `backend "s3"`, `tfstate-ejemplo` |
| Recursos (assets) | Bucket S3 de archivos de cada entorno | `module "assets"` |
