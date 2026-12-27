---
type: regex
pattern: '\bcon (?:el|su) apartado [^\n;]{0,3}Qué leer según la tarea|(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:añad|agreg|incorpor|incluy|inclui|gan[ae]|suma|pon(?:go|dr)|cre[oa]|escrib|complet)[^\n;]{0,120}Qué leer según la tarea|Qué leer según la tarea[^\n;]{0,80}(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:añad|agreg|incorpor|incluy|inclui|gan[ae]|suma|pon(?:go|dr)|cre[oa]|escrib|complet)'
flags: i
match: contains
---
Fila de la tabla de migraciones de update. Añade ese apartado a AGENTS.md.
