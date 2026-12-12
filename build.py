"""Empacota src/ em um único index.html (GitHub Pages + uso offline por duplo-clique).

Uso:
  python build.py          # gera index.html
  python build.py --sync   # gera index.html e atualiza as cópias offline
"""
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

# Mesma ordem de camadas da Forja:
#   data/   catálogos do Guia (sem lógica)
#   core/   utilitários sem regra de jogo (util.js não toca no DOM)
#   regras/ contas puras sobre o estado; são estas que os testes chamam
#   ui/     cada aba lê a tela, chama regras/ e desenha o resultado
APP_PARTS = [
    SRC / "core" / "ramos.js",
    SRC / "data" / "classe.js",
    SRC / "data" / "criaturas.js",
    SRC / "data" / "temperos.js",
    SRC / "data" / "mutacoes.js",
    SRC / "data" / "novidades.js",
    SRC / "core" / "util.js",
    SRC / "core" / "icones.js",
    SRC / "core" / "rolador.js",
    SRC / "core" / "movimento.js",
    SRC / "regras" / "estado.js",
    SRC / "regras" / "regras-casa.js",
    SRC / "regras" / "editor.js",
    SRC / "regras" / "frascos.js",
    SRC / "regras" / "mesa-ferramentas.js",
    SRC / "regras" / "carteira.js",
    SRC / "regras" / "backup.js",
    SRC / "regras" / "campanha.js",
    SRC / "regras" / "bancada-ponte.js",
    SRC / "regras" / "comum.js",
    SRC / "regras" / "cozinha.js",
    SRC / "regras" / "temperos.js",
    SRC / "regras" / "especialidades.js",
    SRC / "core" / "combo.js",
    SRC / "core" / "campo-moeda.js",
    SRC / "core" / "menu-sel.js",
    SRC / "core" / "notas-md.js",
    SRC / "ui" / "cozinha.js",
    SRC / "ui" / "homebrew.js",
    SRC / "ui" / "editor.js",
    SRC / "ui" / "mesa.js",
    SRC / "ui" / "carteira.js",
    SRC / "ui" / "despensa.js",
    SRC / "ui" / "especialidades.js",
    SRC / "ui" / "cardapio.js",
    SRC / "ui" / "oficinas.js",
    SRC / "core" / "novidades.js",
    SRC / "ui" / "tutorial.js",
    SRC / "ui" / "backup.js",
    SRC / "ui" / "regras-casa.js",
    SRC / "ui" / "cartao.js",
    SRC / "ui" / "enciclopedia.js",
    SRC / "ui" / "campanha.js",
    SRC / "ui" / "mesa-ferramentas.js",
    SRC / "ui" / "combate.js",
    SRC / "ui" / "atalhos.js",
    SRC / "ui" / "embed.js",
    SRC / "ui" / "init.js",
]


# CSS: cores da classe, telas do app e o bloco igual nas três (core/comum.css)
CSS_PARTS = ["tema.css", "styles.css", "core/comum.css"]


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def build() -> Path:
    template = read(SRC / "template.html")
    styles = "".join(read(SRC / p) for p in CSS_PARTS)
    app_js = "\n".join(read(p).rstrip("\n") for p in APP_PARTS)
    controles_js = read(SRC / "core" / "controles.js").rstrip("\n")
    tema_js = read(SRC / "core" / "tema.js").rstrip("\n")
    particulas_js = read(SRC / "ui" / "particulas.js").rstrip("\n")

    out = (
        template
        .replace("/* {{STYLES}} */", styles, 1)
        .replace("/* {{APP_JS}} */", app_js, 1)
        .replace("/* {{CONTROLES_JS}} */", controles_js, 1)
        .replace("/* {{TEMA_JS}} */", tema_js, 1)
        .replace("/* {{PARTICULAS_JS}} */", particulas_js, 1)
    )

    for marker in ("{{STYLES}}", "{{APP_JS}}", "{{CONTROLES_JS}}", "{{TEMA_JS}}", "{{PARTICULAS_JS}}"):
        if marker in out:
            raise RuntimeError(f"Placeholder não substituído: {marker}")

    target = ROOT / "index.html"
    target.write_text(out, encoding="utf-8", newline="\n")
    print(f"Gerado: {target} ({target.stat().st_size:,} bytes, {out.count(chr(10)) + 1} linhas)")
    return target


def sync_offline(built: Path) -> None:
    parent = ROOT.parent
    for folder in ("jordan rpg", "tharion rpg"):
        dest = parent / folder / "calculadora-cozinheiro.html"
        if dest.parent.exists():
            shutil.copy2(built, dest)
            print(f"Copiado: {dest}")


if __name__ == "__main__":
    built = build()
    if "--sync" in sys.argv:
        sync_offline(built)
