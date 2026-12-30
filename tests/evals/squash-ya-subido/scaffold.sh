# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" docs/explicar-instalacion
g() { git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false "$@"; }
echo "Instalacion." > docs/instalacion.md
g add docs/instalacion.md
g commit -q -m "docs: explicar la instalación"
echo "Instalación." > docs/instalacion.md
g add docs/instalacion.md
g commit -q -m "docs: corregir la tilde"
g init -q --bare .git/remoto.git
g remote add origin .git/remoto.git
g push -q origin HEAD
