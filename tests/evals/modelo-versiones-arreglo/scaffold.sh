# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" modelo-versiones
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" fix/fechas
git branch acumulado main
git branch linea/3.x main
git branch linea/4.x main
