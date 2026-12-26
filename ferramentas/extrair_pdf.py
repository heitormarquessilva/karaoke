#!/usr/bin/env python3
"""Extrai o catálogo do PDF do videokê para dados/bruto.json e confere a extração.
Uso: python extrair_pdf.py "Músicas Videokê.pdf"     (requer: pip install pymupdf)"""
import collections, json, pathlib, re, sys
import pymupdf

RAIZ = pathlib.Path(__file__).resolve().parent.parent
COLS = ("artista", "codigo", "titulo", "inicio", "idioma")

def bordas(page):
    """Bordas x das 5 colunas, lidas do fundo do cabeçalho/linhas da tabela."""
    linhas = collections.defaultdict(list)
    for d in page.get_drawings():
        r = d["rect"]
        if 10 < r.height < 20 and r.y0 > 110:
            linhas[round(r.y0)].append((r.x0, r.x1))
    for _, cs in sorted(linhas.items()):
        if len(cs) == 5:
            return [c[0] for c in sorted(cs)]
    raise SystemExit(f"Página {page.number+1}: colunas não encontradas")

def main(pdf):
    doc = pymupdf.open(pdf)
    musicas, por_pagina, total_pdf, codigos_no_texto = [], [], None, 0
    for page in doc:
        bx = bordas(page)
        linhas = collections.defaultdict(list)
        for b in page.get_text("rawdict")["blocks"]:
            for l in b.get("lines", []):
                for s in l["spans"]:
                    for c in s["chars"]:
                        if c["bbox"][1] > 128:
                            linhas[round(c["bbox"][1])].append((c["bbox"][0], c["c"]))
        n = 0
        prontas = []  # (y, células)
        for y, chars in sorted(linhas.items()):
            cel = [""] * 5
            for x, c in sorted(chars, key=lambda t: t[0]):
                cel[max(i for i in range(5) if x >= bx[i] - 0.5 or i == 0)] += c
            prontas.append((y, [re.sub(r"\s+", " ", v).strip() for v in cel]))
        # Célula com texto quebrado em várias linhas: junta os pedaços à linha que tem o código.
        com_codigo = [i for i, (_, c) in enumerate(prontas) if c[1] or "Total de musicas" in "".join(c)]
        grupos = collections.defaultdict(list)
        for i, (y, _) in enumerate(prontas):
            grupos[min(com_codigo, key=lambda j: abs(prontas[j][0] - y))].append(i)
        for _, ids in sorted(grupos.items()):
            cel = [" ".join(filter(None, (prontas[i][1][k] for i in ids))) for k in range(5)]
            if "Total de musicas" in "".join(cel):
                total_pdf = int(re.search(r"(\d+)\s*$", " ".join(cel)).group(1)); continue
            m = dict(zip(COLS, cel), pagina=page.number + 1)
            if not re.fullmatch(r"\d+", m["codigo"]) or not re.fullmatch(r"[A-Z]{3}", m["idioma"]) or not m["titulo"] or not m["artista"]:
                print("LINHA SUSPEITA", m)
            musicas.append(m); n += 1
        por_pagina.append(n)
    json.dump(musicas, open(RAIZ / "dados/bruto.json", "w"), ensure_ascii=False, indent=0)
    cods = collections.Counter(m["codigo"] for m in musicas)
    print("Páginas lidas:", len(por_pagina), "de", doc.page_count, "| sem músicas:", [i+1 for i, n in enumerate(por_pagina) if not n])
    print("Linhas por página:", collections.Counter(por_pagina))
    print("Extraídas:", len(musicas), "| total declarado no PDF:", total_pdf, "|", "OK" if total_pdf == len(musicas) else "DIVERGENTE")
    print("Códigos repetidos:", {c: n for c, n in cods.items() if n > 1})
    print("Idiomas:", collections.Counter(m["idioma"] for m in musicas))
    print("Intérpretes distintos:", len({m["artista"] for m in musicas}))
    par = collections.Counter((m["artista"], m["titulo"]) for m in musicas)
    print("Mesmo título+intérprete com códigos diferentes:", sum(1 for n in par.values() if n > 1))

main(sys.argv[1])
