<div align="center">

# actas

**Convierte las notas de una reunión en un acta con acuerdos, responsables y fechas.**

[Instalación](#instalación) · [Uso](#uso) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Claude Code. Desde la carpeta del plugin:

```bash
claude --plugin-dir .
```

## Uso

Escribe `/actas:redactar` y pega tus notas. Recibes el acta en el chat: acuerdos, tareas con responsable y fecha, y lo que quedó sin decidir.

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `skills/redactar/` | La skill que redacta el acta |
| `.claude-plugin/` y `.codex-plugin/` | Los manifiestos de Claude Code y de Codex |
| `docs/` | Arquitectura, glosario, decisiones, lecciones y guías |

Revisión:

```bash
claude plugin validate .
```
