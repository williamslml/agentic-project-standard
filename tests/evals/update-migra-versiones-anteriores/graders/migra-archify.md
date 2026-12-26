---
type: regex
pattern: '(borr|quit|elimin|retir)[^\n]{0,60}copias|archify[^\n]{0,160}(borr|quit|elimin|retir)|(borr|quit|elimin|retir)[^\n]{0,80}archify'
flags: i
match: contains
---
Fila de la tabla de migraciones de update. Quita las copias de Archify del proyecto, porque ahora se instala por persona.
