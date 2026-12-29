# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" modelo-integracion
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" fix/pedidos-sin-total
git branch acumulado main
git branch estable main
