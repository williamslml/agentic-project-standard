"""Comprobaciones del repositorio: enlaces, la skill, sus plantillas y el formato de los textos.

Uso: python tests/check.py   (Python 3.11 o superior, sin dependencias)
"""
import json
import pathlib
import re
import sys
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKILL = ROOT / "skills" / "agentic-project-standard"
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
        text = re.sub(r"```.*?```", "", path.read_text(encoding="utf-8"), flags=re.S)
        for target in link.findall(text):
            if re.match(r"[a-z]+:", target) or target.startswith("../../"):
                continue
            file_part, _, anchor = target.partition("#")
            destination = (path.parent / file_part).resolve() if file_part else path
            if not destination.exists():
                problem(path, f"el enlace {target} apunta a algo que no existe")
            elif anchor and destination.suffix == ".md" and anchor not in anchors(destination):
                problem(path, f"el enlace {target} apunta a una sección que no existe")


def check_skill():
    skill_md = SKILL / "SKILL.md"
    text = skill_md.read_text(encoding="utf-8")
    match = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not match:
        problem(skill_md, "falta la cabecera con name y description")
        return
    fields = dict(line.split(": ", 1) for line in match.group(1).splitlines() if ": " in line)
    if fields.get("name") != SKILL.name:
        problem(skill_md, f"name debe ser {SKILL.name}")
    if not 50 <= len(fields.get("description", "")) <= 1024:
        problem(skill_md, "description debe tener entre 50 y 1024 caracteres")

    templates = SKILL / "templates"
    used = set()
    for path in templates.rglob("*"):
        if path.is_file():
            used |= set(re.findall(r"\{\{([A-Z_]+)\}\}", path.read_text(encoding="utf-8")))
    documented = set(re.findall(r"\{\{([A-Z_]+)\}\}", text))
    for mark in sorted(used - documented):
        problem(skill_md, f"la marca {{{{{mark}}}}} de las plantillas no se explica")
    for mark in sorted(documented - used):
        problem(skill_md, f"la marca {{{{{mark}}}}} no se usa en ninguna plantilla")

    agents = (templates / "AGENTS.md").read_text(encoding="utf-8")
    for marker in ("<!-- agentic-project-standard:start -->", "<!-- agentic-project-standard:end -->"):
        if agents.count(marker) != 1 or marker not in text:
            problem(templates / "AGENTS.md", f"{marker} debe aparecer una vez y estar explicado en SKILL.md")


def check_plugin():
    for name in ("marketplace.json", "plugin.json"):
        path = ROOT / ".claude-plugin" / name
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            problem(path, f"no es JSON válido: {error}")
            continue
        if name == "plugin.json" and not (ROOT / data.get("skills", "")).is_dir():
            problem(path, "la carpeta de skills no existe")


def check_text():
    for path in markdown_files():
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if any(unicodedata.category(c) == "So" and ord(c) > 0x2500 for c in line):
                problem(path, f"línea {number}: tiene un emoji o un símbolo decorativo")
            if line != line.rstrip():
                problem(path, f"línea {number}: espacios al final")


def main():
    check_links()
    check_skill()
    check_plugin()
    check_text()
    for line in problems:
        print(line)
    print(f"{len(problems)} problemas" if problems else "Todo correcto.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
