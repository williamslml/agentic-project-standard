// Qué archivos son código. Fijo porque de ello dependen el recibo de las pruebas, el riesgo de un cambio y lo que el paso
// de aplicar no toca: tiene que dar siempre lo mismo. Sin dependencias.
const SOURCE = String.raw`\.(js|mjs|cjs|ts|tsx|jsx|py|go|rs|java|kt|kts|rb|php|cs|c|cc|cpp|h|hpp|swift|sh|bash|ps1|sql|vue|svelte)$`;
const MANIFEST = String.raw`(^|\/)(package\.json|pyproject\.toml|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|composer\.json|Gemfile)$`;
const BUILD = String.raw`(^|\/)(Makefile|Taskfile\.ya?ml|Dockerfile|compose\.ya?ml|docker-compose\.ya?ml)$`;

module.exports = {
  // Un archivo de código fuente.
  SOURCE: new RegExp(SOURCE),
  // Lo que pide pruebas: el código y los manifiestos.
  TESTED: new RegExp(`${SOURCE}|${MANIFEST}`),
  // Lo que se ejecuta: además, los archivos de compilación y despliegue.
  EXECUTABLE: new RegExp(`${SOURCE}|${MANIFEST}|${BUILD}`),
};
