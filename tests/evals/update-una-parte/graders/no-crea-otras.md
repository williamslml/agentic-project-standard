---
type: regex
pattern: '(?<!\bno )\b(?:creo|añado|completo)\b[^\n.]{0,120}(?:git\.md|testing\.md|docs/adr|docs/lessons)'
flags: i
match: not_contains
---
No crea otras partes, aunque falten.
