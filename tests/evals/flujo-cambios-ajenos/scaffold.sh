# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" feat/validar-pedidos
# Deja el trabajo y los cambios ajenos sin confirmar.
echo "// validacion de pedidos" >> src/orders/routes.js
echo "// pendiente de otra persona" > src/users/report.js
echo "" >> package.json
