# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" modelo-integracion
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" fix/otra-cosa
git branch acumulado main
git branch estable main
