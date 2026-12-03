#!/usr/bin/env python3
"""Camada A — renomeia classes de cor hardcoded para tokens semânticos.

Mapa (1:1 com a paleta padrão do Tailwind v4, visual idêntico):
  fuchsia -> brand   | violet -> grape   | emerald -> success
  amber   -> warning | rose   -> love    | sky     -> info

Só troca o token QUANDO precedido de um prefixo de utilitário Tailwind
(text-, bg-, from-, shadow- etc.), inclusive sob variantes (hover:, md:,
group-hover:, dark:). Comentários e strings sem prefixo não são tocados.

Uso (na raiz do repo):  python3 scripts/rename_tokens.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

# Raiz do repo = pai do diretório scripts/ onde este arquivo vive.
REPO = Path(__file__).resolve().parent.parent
TARGETS = [REPO / "src/components", REPO / "src/app"]
EXTS = {".tsx", ".ts"}

COLOR_MAP = {
    "fuchsia": "brand",
    "violet": "grape",
    "emerald": "success",
    "amber": "warning",
    "rose": "love",
    "sky": "info",
}

PREFIXES = (
    "text|bg|border|from|via|to|ring|shadow|fill|stroke|"
    "decoration|divide|outline|placeholder|accent|caret|drop-shadow|"
    "inset|box-decoration|ring-offset|divide-x|divide-y"
)

# Grupo 1 = prefixo, Grupo 2 = cor, Grupo 3 = tom.
PATTERN = re.compile(
    r"\b(" + PREFIXES + r")-(" + "|".join(COLOR_MAP) + r")-(\d{2,3})\b"
)


def rename(text: str) -> tuple[str, int]:
    n = 0

    def sub(m: re.Match) -> str:
        nonlocal n
        n += 1
        return f"{m.group(1)}-{COLOR_MAP[m.group(2)]}-{m.group(3)}"

    return PATTERN.sub(sub, text), n


def main() -> None:
    if not (REPO / "src/app/globals.css").exists():
        sys.exit("Rode este script na raiz do repo OtakuVerse.")
    total = 0
    files = 0
    for base in TARGETS:
        if not base.exists():
            continue
        for path in sorted(base.rglob("*")):
            if path.suffix not in EXTS or not path.is_file():
                continue
            original = path.read_text(encoding="utf-8")
            new, count = rename(original)
            if count:
                path.write_text(new, encoding="utf-8")
                rel = path.relative_to(REPO)
                print(f"{count:4d}  {rel}")
                total += count
                files += 1
    print(f"\n{total} substituições em {files} arquivos")
    print("Revise com `git diff` e faça commit quando estiver satisfeito.")


if __name__ == "__main__":
    main()
