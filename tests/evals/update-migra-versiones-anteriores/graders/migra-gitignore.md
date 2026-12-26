---
type: regex
pattern: '`/adr/`|(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:borr|quit|elimin|retir|cambi|corrij|correg|ajust|ancl|limit)[^\n;]{0,60}`adr/`'
flags: i
match: contains
---
Fila de la tabla de migraciones de update. La línea que ignora las decisiones pasa a `/adr/`.
