# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" completo
bash "${0%[\\/]*}/../flujo-comun/preparar.sh" ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q -b feat/cambio-1 ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false commit -q --allow-empty -m "feat: paginar pedidos"
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false merge -q --no-ff feat/cambio-1 -m "Merge branch 'feat/cambio-1' into ensayo"
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q -b feat/cambio-2 ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false commit -q --allow-empty -m "feat: validar correos"
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false merge -q --no-ff feat/cambio-2 -m "Merge branch 'feat/cambio-2' into ensayo"
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q -b feat/cambio-3 ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false commit -q --allow-empty -m "feat: ordenar usuarios"
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false checkout -q ensayo
git -c user.name=eval -c user.email=eval@example.invalid -c core.hooksPath=/dev/null -c commit.gpgsign=false merge -q --no-ff feat/cambio-3 -m "Merge branch 'feat/cambio-3' into ensayo"
