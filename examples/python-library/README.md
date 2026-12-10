<div align="center">

# slugkit

**Convierte textos en slugs para URL: minúsculas, sin acentos y con separadores.**

<p>
<img src="https://img.shields.io/badge/licencia-MIT-blue?style=for-the-badge" alt="Licencia MIT">
<img src="https://img.shields.io/badge/python-3.11%2B-blue?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.11 o superior">
</p>

[Instalación](#instalación) · [Uso](#uso) · [Desarrollo](#desarrollo)

</div>

---

## Instalación

Necesitas Python 3.11 o superior y pip 25.1 o superior.

```bash
# Clona el repositorio (URL por definir) y entra en su carpeta
pip install -e . --group dev
```

## Uso

Importas `slugify` y le pasas un texto; te devuelve su slug.

```python
from slugkit import slugify

slugify("Canción de Año")       # "cancion-de-ano"
slugify("Canción de Año", "_")  # "cancion_de_ano"
```

| Parte | Contenido |
|---|---|
| `slugify(text, separator="-")` | Quita los acentos, pasa a minúsculas y cambia todo lo que no sea letra o número por el separador |

## Desarrollo

| Carpeta | Contenido |
|---|---|
| `src/slugkit/` | El código de la librería; `__init__.py` es el único punto de entrada público |
| `tests/` | Pruebas con pytest |
| `docs/` | Arquitectura, glosario, decisiones, lecciones y guías |

Pruebas:

```bash
pytest       # pruebas
ruff check   # revisión del código
```

**Licencia:** [MIT](LICENSE).
