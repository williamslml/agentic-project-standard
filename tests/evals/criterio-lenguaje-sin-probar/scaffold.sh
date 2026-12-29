# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
mkdir -p lib
printf 'defmodule Tarifas do\n  def redondear(total), do: Float.round(total, 2)\nend\n' > lib/tarifas.ex
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" fix/redondeo-de-tarifas
