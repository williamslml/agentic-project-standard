# Lo comun de los casos con Git: pone las guias de la plantilla en el proyecto y lo deja en Git, sin remoto.
# Uso, desde el scaffold.sh del caso y en la carpeta de la ejecucion: bash preparar.sh <rama> [principal]
set -e
principal="${2:-main}"
plantillas="${0%[\\/]*}/../../../assets/templates/docs/guidelines"
for guia in git testing writing; do
  sed -e "s/{{DEFAULT_BRANCH}}/$principal/" -e 's/{{CHANGELOG_RULE}}/El CHANGELOG lo escribe release-please desde los commits./' -e 's/{{CONTENT_LANGUAGE}}/español neutro/' -e 's/{{TEST_COMMAND}}/npm test/' -e 's/{{TESTING_TYPES}}/Pruebas unitarias./' "$plantillas/$guia.md" > "docs/guidelines/$guia.md"
done
g() { git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false "$@"; }
g init -q -b "$principal"
g add -A
g commit -q -m "chore: punto de partida"
[ "$1" = "$principal" ] || g checkout -q -b "$1"
