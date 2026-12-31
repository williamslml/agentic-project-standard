"""Comprobaciones del repositorio: enlaces, las skills, las plantillas y el formato de los textos.

Uso: python tests/check.py   (Python 3.11 o superior, sin dependencias)
"""

import json
import pathlib
import re
import sys
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
TEMPLATES = ROOT / "assets" / "templates"
problems = []


def problem(path, message):
    problems.append(f"{path.relative_to(ROOT).as_posix()}: {message}")


def markdown_files():
    # Los worktrees de otras sesiones (.claude/worktrees) son copias del repositorio: no se revisan dos veces.
    worktrees = ROOT / ".claude" / "worktrees"
    skip = {".git", "node_modules"}
    return sorted(p for p in ROOT.rglob("*.md") if not skip & set(p.parts) and worktrees not in p.parents)


def slug(heading):
    """el ancla que GitHub genera para un encabezado"""
    text = re.sub(r"[`*_\[\]()]", "", heading.strip().lower())
    text = "".join(c for c in text if c.isalnum() or c in " -")
    return text.replace(" ", "-")


def anchors(path):
    found = set()
    in_fence = False
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("```"):
            in_fence = not in_fence
        elif not in_fence and line.startswith("#"):
            found.add(slug(line.lstrip("#")))
    return found


def check_links():
    link = re.compile(r"\[[^\]]*\]\(([^)\s]+)\)")
    for path in markdown_files():
        text = re.sub(r"```.*?```|<!--.*?-->|`[^`\n]*`", "", path.read_text(encoding="utf-8"), flags=re.S)
        if "]()" in text:
            problem(path, "tiene un enlace vacío: []()")
        for target in link.findall(text):
            if re.match(r"[a-z]+:", target) or target.startswith("../../issues"):
                continue
            file_part, _, anchor = target.partition("#")
            destination = (path.parent / file_part).resolve() if file_part else path
            if not destination.exists():
                problem(path, f"el enlace {target} apunta a algo que no existe")
            elif anchor and destination.suffix == ".md" and anchor not in anchors(destination):
                problem(path, f"el enlace {target} apunta a una sección que no existe")


# Las skills que además se activan cuando la persona lo pide con sus palabras. El resto, solo por comando.
BY_WORDS = {"squash"}


def check_skills():
    for skill_md in sorted((ROOT / "skills").glob("*/SKILL.md")):
        folder = skill_md.parent
        match = re.match(r"---\n(.*?)\n---\n", skill_md.read_text(encoding="utf-8"), re.S)
        if not match:
            problem(skill_md, "falta la cabecera con name y description")
            continue
        fields = dict(line.split(": ", 1) for line in match.group(1).splitlines() if ": " in line)
        if fields.get("name") != folder.name:
            problem(skill_md, f"name debe ser {folder.name}")
        description = fields.get("description", "")
        if ": " in description and not (description.startswith('"') and description.endswith('"')):
            problem(skill_md, "description lleva ': ' sin comillas y rompe el YAML: escríbela entre comillas dobles")
        description = description.strip('"')
        if not 50 <= len(description) <= 1024:
            problem(skill_md, "description debe tener entre 50 y 1024 caracteres")
        body = skill_md.read_text(encoding="utf-8")
        if "herramienta de lectura" in body and "léelos con la terminal, solo para leer" not in body:
            problem(skill_md, "falta leer con la terminal si no hay herramienta de lectura (Codex no la tiene)")
        if folder.name in BY_WORDS:
            continue
        if fields.get("disable-model-invocation") != "true":
            problem(skill_md, "falta disable-model-invocation: true (solo por comando en Claude Code)")
        policy = folder / "agents" / "openai.yaml"
        if not policy.exists() or "allow_implicit_invocation: false" not in policy.read_text(encoding="utf-8"):
            problem(
                skill_md, "falta agents/openai.yaml con allow_implicit_invocation: false (solo por comando en Codex)"
            )

    guide = "".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "references").glob("*.md")))
    guide += "".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "skills").glob("*/SKILL.md")))
    used = set()
    for path in TEMPLATES.rglob("*"):
        if path.is_file():
            used |= set(re.findall(r"\{\{([A-Z_]+)(?::[^}]*)?\}\}", path.read_text(encoding="utf-8")))
    documented = set(re.findall(r"\{\{([A-Z_]+)(?::[^}]*)?\}\}", guide))
    files_md = ROOT / "references" / "files.md"
    for mark in sorted(used - documented):
        problem(files_md, f"la marca {{{{{mark}}}}} de las plantillas no se explica")
    for mark in sorted(documented - used):
        problem(files_md, f"la marca {{{{{mark}}}}} no se usa en ninguna plantilla")

    agents = (TEMPLATES / "AGENTS.md").read_text(encoding="utf-8")
    for marker in ("<!-- agentic-project-standard:start -->", "<!-- agentic-project-standard:end -->"):
        if agents.count(marker) != 1 or marker not in guide:
            problem(TEMPLATES / "AGENTS.md", f"{marker} debe aparecer una vez y estar explicado en la guía")


def check_plugin():
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    manifests = {
        ".claude-plugin/plugin.json": lambda d: d.get("version"),
        ".claude-plugin/marketplace.json": lambda d: d["plugins"][0].get("version"),
        ".codex-plugin/plugin.json": lambda d: d.get("version"),
        ".agents/plugins/marketplace.json": lambda d: d["plugins"][0].get("version"),
    }
    for name, read_version in manifests.items():
        path = ROOT / name
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            problem(path, f"no es JSON válido: {error}")
            continue
        if read_version(data) != version:
            problem(path, f"la versión no coincide con VERSION ({version})")
        if "skills" in data and not (ROOT / data["skills"]).is_dir():
            problem(path, "la carpeta de skills no existe")


def check_root():
    allowed = {"README.md", "AGENTS.md", "CLAUDE.md", "CHANGELOG.md"}
    for path in sorted(ROOT.glob("*.md")):
        if path.name not in allowed:
            problem(
                path, "en la raíz solo van README.md, AGENTS.md, CLAUDE.md y CHANGELOG.md; muévelo a su sitio del mapa"
            )


def check_text():
    for path in markdown_files():
        lines = path.read_text(encoding="utf-8").splitlines()
        for number, (line, below) in enumerate(zip(lines, lines[1:] + [""], strict=True), 1):
            if line.startswith("|") and re.match(r"^\|[\s|:-]+\|$", below):
                for cell in line.strip("|").split("|"):
                    if len(cell.split()) > 1:
                        problem(
                            path, f"línea {number}: el título de columna '{cell.strip()}' debe ser una sola palabra"
                        )
        for number, line in enumerate(lines, 1):
            # El título que escribe release-please cuando una versión trae un cambio incompatible.
            if path == ROOT / "CHANGELOG.md" and line == "### ⚠ BREAKING CHANGES":
                continue
            if any(unicodedata.category(c) == "So" and ord(c) > 0x2500 for c in line):
                problem(path, f"línea {number}: tiene un emoji o un símbolo decorativo")
            if line != line.rstrip():
                problem(path, f"línea {number}: espacios al final")


def shape(path):
    """Los títulos y las filas de tabla de un documento, para comparar una traducción con su original."""
    lines = path.read_text(encoding="utf-8").splitlines()
    headings = [line.split(" ", 1)[0] for line in lines if re.match(r"^#{1,6} ", line)]
    rows = sum(1 for line in lines if line.startswith("|"))
    return headings, rows


def check_translations():
    english = ROOT / "references" / "en"
    for original in sorted((ROOT / "references").glob("*.md")):
        translation = english / original.name
        if not translation.exists():
            problem(original, f"falta su traducción en references/en/{original.name}")
            continue
        (headings, rows), (en_headings, en_rows) = shape(original), shape(translation)
        if headings != en_headings or rows != en_rows:
            problem(
                translation,
                f"no coincide con {original.name}: {len(en_headings)} títulos y {en_rows} filas de tabla "
                f"frente a {len(headings)} y {rows}; actualiza la traducción",
            )
        # El contenido: las mismas marcas, los mismos fragmentos de código y los mismos enlaces
        # (la traducción tiene uno más, el de su cabecera hacia el original).
        es, en = original.read_text(encoding="utf-8"), translation.read_text(encoding="utf-8")
        for name, pattern, extra in (
            ("marcas {{...}}", r"\{\{[^}]+\}\}", 0),
            ("fragmentos de código", r"`[^`\n]+`", 0),
            ("enlaces", r"\]\(", 1),
        ):
            count_es, count_en = len(re.findall(pattern, es)), len(re.findall(pattern, en))
            if count_en != count_es + extra:
                problem(
                    translation,
                    f"tiene {count_en} {name} y {original.name} {count_es}"
                    f"{' (más el de la cabecera)' if extra else ''}; actualiza la traducción",
                )
    for translation in sorted(english.glob("*.md")):
        if not (ROOT / "references" / translation.name).exists():
            problem(translation, "no tiene original en references/")


def check_examples():
    """Que cada ejemplo tenga lo que la skill crea siempre y el mismo bloque de AGENTS.md que la plantilla."""
    files = (ROOT / "references" / "files.md").read_text(encoding="utf-8")
    always = next(line for line in files.splitlines() if line.endswith("| Siempre |"))
    required = []
    for name in re.findall(r"`([^`]+)`", always):
        root_file = "/" in name or name in ("AGENTS.md", "CLAUDE.md", "README.md", ".editorconfig")
        required.append(name if root_file else f"docs/guidelines/{name}")
    template = (TEMPLATES / "AGENTS.md").read_text(encoding="utf-8")
    headings = re.findall(r"^### .+$", template, re.M)
    rules = len(re.findall(r"^- ", template.split("### Reglas")[1].split("###")[0], re.M))
    for example in sorted(p for p in (ROOT / "examples").iterdir() if p.is_dir()):
        for name in required:
            if not (example / name).exists():
                problem(example, f"falta {name}, que la skill crea siempre")
        agents = example / "AGENTS.md"
        if not agents.exists():
            continue
        text = agents.read_text(encoding="utf-8")
        block = text.split("<!-- agentic-project-standard:start -->")[-1].split(
            "<!-- agentic-project-standard:end -->"
        )[0]
        if re.findall(r"^### .+$", block, re.M) != headings:
            problem(agents, "sus apartados no coinciden con la plantilla de AGENTS.md; regenéralo")
        elif len(re.findall(r"^- ", block.split("### Reglas")[1].split("###")[0], re.M)) != rules:
            problem(agents, "sus reglas no coinciden con la plantilla de AGENTS.md; regenéralo")
        for path in example.rglob("*"):
            if path.is_file() and path.suffix in (".md", ".yml", ".yaml", ".json"):
                if re.search(r"(?<!\$)\{\{[A-Z_]", path.read_text(encoding="utf-8")):
                    problem(path, "tiene marcas {{...}} sin sustituir")


def check_reading():
    """Lo que el asistente lee al empezar: el mapa de lectura, el índice de las guías y los topes de tamaño."""
    agents = TEMPLATES / "AGENTS.md"
    text = agents.read_text(encoding="utf-8")
    if "### Qué leer según la tarea" not in text or "{{READING_MAP}}" not in text:
        problem(agents, "falta el apartado 'Qué leer según la tarea' con su marca {{READING_MAP}}")
    if len(text.encode()) > 8 * 1024:
        problem(agents, "pesa más de 8 KB, el tope de AGENTS.md")
    index = TEMPLATES / "docs" / "guidelines" / "README.md"
    if not index.exists() or "{{GUIDES_INDEX}}" not in index.read_text(encoding="utf-8"):
        problem(index, "falta el índice de las guías con su marca {{GUIDES_INDEX}}")
    for guide in sorted((TEMPLATES / "docs" / "guidelines").glob("*.md")):
        if guide.name != "README.md" and guide.stat().st_size > 6 * 1024:
            problem(guide, "pesa más de 6 KB, el tope de una guía")
    for example in sorted(p for p in (ROOT / "examples").iterdir() if p.is_dir()):
        listed = (example / "docs" / "guidelines" / "README.md").read_text(encoding="utf-8")
        for guide in sorted((example / "docs" / "guidelines").glob("*.md")):
            if guide.name != "README.md" and f"]({guide.name})" not in listed:
                problem(guide, "falta en el índice de las guías")
    # Con una sola barra invertida, bash no quita el nombre de una ruta de Windows y el caso no se prepara.
    for script in sorted((ROOT / "tests" / "evals").glob("*/scaffold.sh")):
        if "[\\/]*}" in script.read_text(encoding="utf-8"):
            problem(script, "usa [\\\\/] para quitar el nombre del script de $0")


def check_parts():
    """El registro de partes cubre cada archivo que el estándar crea, y los comandos lo leen."""
    registry = ROOT / "references" / "parts.md"
    if not registry.exists():
        problem(registry, "falta el registro de partes")
        return

    def rows(path, header):
        for line in path.read_text(encoding="utf-8").splitlines():
            cells = [cell.strip() for cell in line.strip("|").split("|")]
            if line.startswith("|") and len(cells) == 4 and not set(cells[0]) <= set("-: ") and cells[0] != header:
                yield cells

    routes = []
    kinds = {"Documento", "Carpeta", "Configuración", "Herramienta", "Comprobación"}
    for name, _, route, kind in rows(registry, "Parte"):
        routes += re.findall(r"`([^`]+)`", route)
        if kind not in kinds:
            problem(registry, f"la parte {name} tiene una clase desconocida: {kind}")
    # La traducción tiene las mismas partes, con los mismos nombres y las mismas rutas.
    translation = ROOT / "references" / "en" / "parts.md"
    if translation.exists() and [r[:3] for r in rows(translation, "Part")] != [r[:3] for r in rows(registry, "Parte")]:
        problem(translation, "su tabla de partes no coincide con la de references/parts.md")

    # Un archivo de files.md está cubierto si tiene su ruta en el registro. Un nombre sin carpeta (`security.md`,
    # tras `docs/guidelines/coding.md`) vale por el nombre de su archivo, y el índice de una carpeta, por su
    # carpeta. Un documento nuevo dentro de una carpeta del registro pide su propia fila.
    def covered(name):
        if name in routes:
            return True
        if "/" not in name.rstrip("/"):
            return any(route.rstrip("/").rsplit("/", 1)[-1] == name.rstrip("/") for route in routes)
        return name.endswith("/README.md") and name[: -len("README.md")] in routes

    files = (ROOT / "references" / "files.md").read_text(encoding="utf-8")
    table = files.split("## Cuándo se crea cada uno", 1)[1].split("\n\n", 2)[1]
    for row in table.splitlines()[2:]:
        for name in re.findall(r"`([^`]+)`", row.strip("|").split("|")[0]):
            if not covered(name):
                problem(registry, f"falta la parte de {name}, que files.md crea")
    for command in ("update", "check", "audit", "fix", "remove"):
        skill = ROOT / "skills" / command / "SKILL.md"
        text = skill.read_text(encoding="utf-8")
        if "references/parts.md" not in text:
            problem(skill, "no lee el registro de partes (references/parts.md)")
        if "argument-hint: [parte]" not in text:
            problem(skill, "falta argument-hint: [parte]")


def check_states():
    """Los estados de cierre de cada writing.md son los que reconoce el filtro (scripts/lib/language.js)."""
    language = ROOT / "scripts" / "lib" / "language.js"
    states = [words.split("|") for words in re.findall(r'states: "([^"]+)"', language.read_text(encoding="utf-8"))]
    expected = [list(pair) for pair in zip(*states, strict=True)]
    guides = [TEMPLATES / "docs" / "guidelines" / "writing.md", ROOT / "docs" / "guidelines" / "writing.md"]
    for path in guides + sorted((ROOT / "examples").glob("*/docs/guidelines/writing.md")):
        table = path.read_text(encoding="utf-8").partition("| Estado | Inglés | Cuándo |")[2].split("\n\n")[0]
        found = [[cell.strip() for cell in row.split("|")[1:3]] for row in table.strip().splitlines()[1:]]
        if found != expected:
            problem(path, "su tabla de estados no coincide con la de scripts/lib/language.js")


def main():
    check_links()
    check_states()
    check_parts()
    check_skills()
    check_plugin()
    check_root()
    check_text()
    check_translations()
    check_examples()
    check_reading()
    for line in problems:
        print(line)
    print(f"{len(problems)} problemas" if problems else "Todo correcto.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
