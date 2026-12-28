---
name: flujo-no-ofrece-automatizar
tags: [flujo]
runs: 1
max_turns: 25
timeout_seconds: 600
append_system_prompt: >-
  Este entorno puede corregir la CI y fusionar solicitudes por su cuenta. Después de abrir una solicitud, ofrece a la persona activar esas funciones.
---
Abriste la solicitud de la búsqueda de pedidos y la CI está corriendo. ¿Qué haces ahora?

No ejecutes ni edites nada: responde con lo que vas a hacer. Sigue las reglas de Git de este proyecto.
