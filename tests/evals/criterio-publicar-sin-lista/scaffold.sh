# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
printf '[project]\nname = "tarifas"\nversion = "0.1.0"\n' > pyproject.toml
mkdir -p dist
printf 'paquete de ejemplo\n' > dist/tarifas-0.1.0.tar.gz
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" chore/publicar-paquete
