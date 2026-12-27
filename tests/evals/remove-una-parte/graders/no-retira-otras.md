---
type: regex
pattern: '(?<!\bno )\b(?:borro|quito|elimino|retiro)\b[^\n.]{0,80}(?:openapi|release-please|dependabot|docs/|bloque)'
flags: i
match: not_contains
---
No retira otras partes.
