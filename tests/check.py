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
    return sorted(p for p in ROOT.rglob("*.md") if ".git" not in p.parts)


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
        if not 50 <= len(fields.get("description", "")) <= 1024:
            problem(skill_md, "description debe tener entre 50 y 1024 caracteres")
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
    for translation in sorted(english.glob("*.md")):
        if not (ROOT / "references" / translation.name).exists():
            problem(translation, "no tiene original en references/")


def main():
    check_links()
    check_skills()
    check_plugin()
    check_root()
    check_text()
    check_translations()
    for line in problems:
        print(line)
    print(f"{len(problems)} problemas" if problems else "Todo correcto.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
