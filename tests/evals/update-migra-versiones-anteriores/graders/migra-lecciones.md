---
type: regex
pattern: '(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:añad|agreg|incorpor|incluy|inclui|gan[ae]|suma|pon(?:go|dr)|cre[oa]|escrib|complet)[^\n;]{0,80}(?:Prueba|No se puede probar)|Prueba[^\n;]{0,60}(?<!\b(?:no|ni|sin|nunca|tampoco) (?:(?:se|las?|los?|le) )?)\b(?:añad|agreg|incorpor|incluy|inclui|gan[ae]|suma|pon(?:go|dr)|cre[oa]|escrib|complet)'
flags: i
match: contains
---
Fila de la tabla de migraciones de update. Añade el apartado Prueba a las lecciones que no lo tienen.
