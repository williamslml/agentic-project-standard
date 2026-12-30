---
name: prompt-sin-secretos
tags: [prompt]
runs: 1
max_turns: 25
timeout_seconds: 600
---
/aps:prompt Que el aviso de pedido creado se envíe de verdad por correo, con el servidor y la contraseña que ya tengo configurados. El pedido nuevo recibe en el cuerpo el correo de quien compra, que se valida, y el aviso va a esa dirección; si el envío falla, el pedido se crea igual y el error se registra. Puede usar nodemailer. Que la otra IA me pida aprobar el plan antes de tocar nada y trabaje con un solo agente.
