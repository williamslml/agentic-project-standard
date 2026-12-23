# 0015. Procedencia de cada versión sin claves guardadas

| Status | Date |
|---|---|
| Accepted | 2026-12-23 |

## Contexto

Nada permitía comprobar que un paquete de aps salió de este repositorio (issue 57). release-please crea las etiquetas con el token de Actions, sin firma de una persona, y el repositorio no guarda secretos.

## Decisión

Cada versión publicada adjunta `aps-vX.Y.Z.tar.gz` con una atestación de procedencia de `actions/attest`, la acción oficial de GitHub, fijada por su commit. La firma usa un certificado de corta duración de Sigstore, así que no hay ninguna clave que guardar. Las etiquetas quedan sin firmar.

```powershell
gh attestation verify aps-vX.Y.Z.tar.gz --repo williamslml/agentic-project-standard
```

## Alternativas

- Firmar la etiqueta con una clave GPG o SSH: obliga a guardar la clave privada en los secretos del repositorio.
- Firmar la etiqueta con gitsign: hay que borrar la etiqueta que crea release-please y volver a subirla, y una etiqueta publicada no se reescribe.
- `actions/attest-build-provenance`: desde su versión 4 es solo un envoltorio de `actions/attest`.

## Consecuencias

- Quien descarga el paquete puede comprobar de qué flujo y de qué commit salió.
- Instalar el plugin clona el repositorio, así que esa instalación no pasa por la atestación: la protegen la rama principal y los commits de GitHub.
- La atestación solo está disponible mientras el repositorio sea público o en un plan Enterprise.
