# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" docs/explicar-instalacion
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false commit -q --allow-empty -m "docs: explicar la instalación"
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q main
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false merge -q --no-ff docs/explicar-instalacion -m "Merge branch 'docs/explicar-instalacion'"
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q docs/explicar-instalacion
