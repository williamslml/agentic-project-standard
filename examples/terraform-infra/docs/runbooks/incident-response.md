# Responder a un incidente

| Status | Verified |
|---|---|
| Needs review | — |

<!-- Status: Active o "Needs review" si el sistema cambió y nadie lo ha comprobado. Verified: la última vez que se siguió entero. -->

## Cuándo usarlo

Cuando producción falla o se comporta mal para los usuarios.

## Requisitos previos

<!-- Accesos, herramientas y versiones necesarios. -->
- Credenciales de AWS con acceso al entorno `prod`.

## Pasos

<!-- Confirmar el alcance, avisar, mitigar (volver atrás con deploy.md si hace falta), resolver y comunicar el cierre. Cada paso con el comando exacto. -->
1. Ver si la infraestructura se separó del código: `make build ENV=prod`.
2. Si el fallo empezó con un despliegue, volver atrás con [deploy](deploy.md#volver-atrás).
3. Resto de pasos: por definir.

## Cómo comprobar que salió bien

El servicio funciona y se comunicó el cierre a quien estaba afectado.

## Si algo falla

Escalar a <!-- quién --> (por definir). Después, escribir el postmortem en docs/postmortems/.
