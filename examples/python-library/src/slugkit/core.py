import re
import unicodedata


def slugify(text: str, separator: str = "-") -> str:
    """Convierte un texto en un slug: minúsculas, sin acentos y con separadores."""
    normalized = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", separator, normalized.lower()).strip(separator)
