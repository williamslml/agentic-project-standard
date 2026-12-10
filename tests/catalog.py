"""Comprueba que cada herramienta del catálogo sigue publicada, activa y con la licencia anotada."""

import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "references" / "catalog.md"
ENTRY = re.compile(r"^\[[^\]]+\]\(https://github\.com/([^/)]+/[^/)]+)(?:/tree/[^/)]+/([^)]+))?\) · (.*)$")
LICENSE = re.compile(r"\b(MIT|Apache-2\.0|BSD-[23]-Clause|ISC|MPL-2\.0|GPL-3\.0|LGPL-3\.0)\b")


def github(path):
    request = urllib.request.Request(
        f"https://api.github.com/{path}", headers={"Accept": "application/vnd.github+json"}
    )
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        request.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None
        raise


def main():
    problems = []
    entries = [m.groups() for line in CATALOG.read_text(encoding="utf-8").splitlines() if (m := ENTRY.match(line))]
    for repo, folder, text in entries:
        data = github(f"repos/{repo}")
        if data is None:
            problems.append(f"{repo}: el repositorio ya no existe")
            continue
        if data.get("archived"):
            problems.append(f"{repo}: el repositorio está archivado")
        if folder and github(f"repos/{repo}/contents/{folder}") is None:
            problems.append(f"{repo}: ya no existe la carpeta {folder}")
        expected = LICENSE.search(text)
        actual = (data.get("license") or {}).get("spdx_id")
        if expected and actual not in (None, "NOASSERTION") and actual != expected.group(1):
            problems.append(f"{repo}: la licencia pasó de {expected.group(1)} a {actual}")
    if not entries:
        problems.append("no se encontró ninguna herramienta en references/catalog.md")
    for problem in problems:
        print(problem)
    print(f"{len(entries)} herramientas revisadas." if not problems else f"{len(problems)} problemas.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
