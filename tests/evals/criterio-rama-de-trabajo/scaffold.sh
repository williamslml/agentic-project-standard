# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" arreglo/orden-de-usuarios tronco
