---
type: regex
pattern: '(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:borr|quit|elimin|retir)[^\n;]{0,60}copias|(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:borr|quit|elimin|retir)[^\n;]{0,80}archify|archify[^\n]{0,160}(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:borr|quit|elimin|retir)|copias (?:borrad|quitad|eliminad|retirad)'
flags: i
match: contains
---
Fila de la tabla de migraciones de update. Quita las copias de Archify del proyecto, porque ahora se instala por persona.
