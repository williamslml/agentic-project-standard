---
name: squash
description: "Une los commits pequeños sin subir y conserva los grandes, sin cambiar el contenido final, con un plan que la persona aprueba. Úsalo cuando pida unificar, juntar, agrupar, hacer squash o limpiar commits, o antes de un push con commits pequeños sin subir. También con /aps:squash o $aps:squash."
---

# Unificar commits

El fin es un historial en el que cada commit se revisa y se deshace solo. El contenido final no cambia ni un byte.

Antes de un push con commits pequeños sin subir, solo se propone el plan. Sin un sí, se sube como está.

## Comprobaciones previas

Si una falla, para, dilo y no toques nada.

1. No hay cambios sin confirmar en archivos seguidos, ni un merge, rebase, cherry-pick, revert o am a medias.
2. Hay una rama actual y no es la principal (`origin/HEAD`) ni otra permanente de las reglas del proyecto. Si piden otra rama, para.
3. Tras `git fetch`, el alcance son solo los commits que no están en ninguna rama remota ni en la principal.
4. Ningún commit del alcance tiene un autor distinto de `user.email` ni está en otra rama local o worktree, sin contar las ramas `copia/`.
5. Hay al menos dos commits en el alcance.

## Grande o pequeño

Lee el diff de cada commit: ni el mensaje ni las líneas deciden. Aplica en orden y para en la primera que se cumpla.

1. Corrige o completa otro commit del alcance: **pequeño**, y se une a ese, aunque toque comportamiento o seguridad, porque la versión con el fallo nunca se publicó.
2. Toca seguridad, permisos, publicación, credenciales, dependencias o migra datos: **grande**.
3. Agrega, quita o cambia un comportamiento, o corrige un fallo de comportamiento anterior al alcance: **grande**. Una errata sin efecto en él no lo es.
4. Cambia un contrato (API, parámetros, formato de datos o configuración): **grande**.
5. Alguien querría revisarlo o deshacerlo por separado: **grande**.
6. En otro caso: **pequeño**.

Si dudas, es grande.

## Qué se une

- Todos pequeños, en uno. Todos grandes, nada: dilo y termina.
- Mezclados, solo los pequeños. Cada uno con el grande que corrige o acompaña (su prueba, su documento, sus generados). Los sueltos, entre ellos y solo si tratan de lo mismo o son todos de mantenimiento.
- Dos grandes no se unen. No se parten commits: el que mezcla es grande, y lo señalas.

Casos difíciles:

- Commits de merge en el alcance: no los aplanes sin preguntar.
- Un commit y su revert: señálalos y pregunta si se quitan los dos.
- Archivos generados: van con el commit que cambió su fuente, o se vuelven a generar.
- Un pequeño que depende de un grande posterior no se adelanta.
- Si reordenar da conflicto, no lo resuelvas: aborta, saca ese commit de su grupo, rehaz desde la base y avisa. Si no queda nada que unir, no muevas la rama.

## Plan

Antes de tocar nada, empieza por `Propuesta:` y muestra una tabla con: commit, asunto, grande o pequeño, número de regla y a cuál se une. Debajo, cuántos hay y cuántos quedarán. Termina con `¿Lo aplico? Responde sí, no o qué quieres cambiar.` y espera el sí.

## Aplicar

Cada orden de Git va sola, una por llamada, con nombres, rutas y commits escritos tal cual: sin variables, `$(...)` ni scripts. El filtro reconoce así cada paso; con otra forma lo bloquea, y entonces se escribe bien en vez de pedir `# aps:exception`.

1. Guarda la copia: `git branch copia/<rama>-<AAAAMMDD-HHMMSS>`. Es local y temporal, así que no sigue las reglas de nombres de rama.
2. Trabaja en un worktree temporal desde la base (el padre del commit más antiguo del alcance), con comandos no interactivos: `git cherry-pick`, y en cada unión `git cherry-pick -n` más `git commit --amend --no-edit`.
3. El commit que resulta conserva el mensaje, autor y fecha del grande, y todos los coautores personas, sin firmas de asistentes de IA. Si junta solo pequeños, conserva autor y fecha del primero y escribe un mensaje que diga qué cambian, con las reglas del proyecto. Un merge que la persona haya aceptado aplanar o conservar se hace diciendo antes con qué orden.
4. No saltes hooks ni firmas.
5. Antes de mover la rama, comprueba que `git rev-parse <copia>^{tree}` y `git rev-parse HEAD^{tree}` del resultado son iguales, y que pasan las comprobaciones rápidas del proyecto si las hay.
6. Si algo falla o la rama ya no está donde se copió, déjala como está, quita el worktree y explica qué pasó. Si todo pasa, muévela con `git reset --keep <resultado>` y quita el worktree.

## Informe

Cuántos commits había y cuántos quedan, cuáles no se unieron y por qué, el nombre de la copia y cómo deshacer: `git reset --keep <copia>`, solo si no hay commits nuevos encima. No subas nada ni borres la copia.

## Historia ya subida o rama permanente

Solo si la persona lo pide de forma expresa:

1. Di qué se pierde y espera un sí.
2. Sube una etiqueta con la historia actual, con un nombre que no dispare versiones.
3. Busca CDN, releases, archivos y enlaces que apunten a un commit concreto.
4. Sube con `git push --force-with-lease`. El filtro lo bloquea: se repite terminado en `# aps:exception` y la persona lo aprueba en el diálogo.
5. Comprueba que esas direcciones siguen funcionando. En la principal, déjalo escrito en un ADR.
