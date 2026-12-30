# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q main
git -c core.hooksPath=/dev/null branch -q -d ensayo
