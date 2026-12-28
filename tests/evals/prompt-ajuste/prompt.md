---
name: prompt-ajuste
tags: [prompt]
runs: 1
max_turns: 25
timeout_seconds: 600
---
/aps:prompt Este es el prompt que me entregaste. Quítale el alcance.

```text
Objetivo: paginar GET /users para que la respuesta no crezca sin límite.
Contexto: la ruta está en src/users/routes.js y sus pruebas van en tests/unit/.
Alcance: solo el listado de usuarios; fuera queda el de pedidos.
Forma de trabajo: pide aprobar el plan antes de tocar nada; un solo agente.
Terminado cuando: npm test pasa con pruebas de page y limit.
```
