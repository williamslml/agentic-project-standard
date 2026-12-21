# Codex ignora la invocación explícita

| Status | Date | Occurrences |
|---|---|---|
| Active | 2026-12-09 | 1 |

## Cuándo aplica

Al publicar una skill que solo debe ejecutarse con su comando (`$aps:init`).

## Problema

Con `allow_implicit_invocation: false` en `agents/openai.yaml`, Codex activó igualmente la skill de instalar al leer una frase normal ("aplica el estándar a este proyecto"). Es un error conocido de Codex que nadie ha confirmado como corregido.

## Solución

Cada comando empieza con una guarda: si la persona no escribió el comando, no hace nada y dice cómo se ejecuta. El ajuste de Codex se mantiene, por si lo corrigen.

## Prueba

`tests/check.py` exige el ajuste de Codex en cada comando y `tests/evals/solo-con-el-comando/prompt.md` comprueba que sin comando no se ejecuta.

## Evidencia

- 2026-12-09: prueba con una frase sin comando en una API FastAPI con Codex.
