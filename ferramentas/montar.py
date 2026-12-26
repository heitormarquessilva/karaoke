#!/usr/bin/env python3
"""Junta dados/bruto.json (PDF) + dados/generos.json (gênero por intérprete) + dados/ajustes.json
(correções por código) em docs/dados/catalogo.json e gera Karaoke.html, versão de arquivo único.
Uso: python3 ferramentas/montar.py      (não precisa instalar nada)

ajustes.json, exemplo: {"15448": {"genero": "Samba"}, "4920": {"origem": "Estrangeira"}}"""
import collections, json, pathlib, re, unicodedata

R = pathlib.Path(__file__).resolve().parent.parent
ler = lambda p: json.loads((R / p).read_text(encoding="utf-8"))
bruto, generos, ajustes = ler("dados/bruto.json"), ler("dados/generos.json"), ler("dados/ajustes.json")
chave = lambda s: re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()).strip()

IDIOMAS_FORA = {"JAP"}  # idiomas que não entram no aplicativo; bruto.json guarda o PDF completo
bruto = [m for m in bruto if m["idioma"] not in IDIOMAS_FORA]

inteiros = {chave(m["artista"]) for m in bruto if " - " not in m["artista"]}
def interpretes(nome):
    """Separa duetos. Nome cortado pelo PDF ("Marcel...") não vira artista: não dá para saber quem é."""
    if nome.startswith("Disney"): return [nome]
    partes = re.split(r"\s+-\s*|\s*-\s+", nome)
    if len(partes) == 1 and "-" in nome and chave(nome.split("-")[0]) in inteiros and len(nome.split("-")[0]) > 3:
        partes = nome.split("-")
    if len(partes) == 1: return [nome]
    return [p.strip() for p in partes if p.strip() and not p.strip().endswith("...")] or [nome]

famosas = set(ler("dados/lista-reduzida.json"))  # códigos da aba "Reduzida"

grafias = collections.defaultdict(collections.Counter)
for m in bruto:
    m["interpretes"] = interpretes(m["artista"])
    for a in m["interpretes"]: grafias[chave(a) or a][a] += 1
acentos = lambda s: sum(ord(c) > 127 for c in s)
oficial = {k: max(c, key=lambda s: (acentos(s), c[s])) for k, c in grafias.items()}
genero_por_chave = {chave(a): g for a, g in generos.items()}

def genero(m):
    if m["artista"] in generos: return generos[m["artista"]]
    for a in m["interpretes"]:
        if chave(a) in genero_por_chave: return genero_por_chave[chave(a)]
    return "Sem classificação"

saida = []
for m in bruto:
    s = {"codigo": m["codigo"], "titulo": m["titulo"], "artista": m["artista"], "genero": genero(m),
         "origem": "Brasileira" if m["idioma"] == "BRA" else "Estrangeira", "idioma": m["idioma"], "inicio": m["inicio"]}
    nomes = list(dict.fromkeys(oficial[chave(a) or a] for a in m["interpretes"]))
    if m["codigo"] in famosas: s["famosa"] = True
    if nomes != [m["artista"]]: s["interpretes"] = nomes
    s.update(ajustes.get(m["codigo"], {}))
    saida.append(s)
if famosas - {m["codigo"] for m in bruto}: print("AVISO: códigos em lista-reduzida.json que não existem no catálogo:", famosas - {m["codigo"] for m in bruto})
desconhecidos = set(ajustes) - {m["codigo"] for m in bruto}
if desconhecidos: print("AVISO: códigos em ajustes.json que não existem no catálogo:", desconhecidos)

texto = "[\n" + ",\n".join(json.dumps(s, ensure_ascii=False, separators=(",", ":")) for s in saida) + "\n]\n"
(R / "docs/dados/catalogo.json").write_text(texto, encoding="utf-8")

html = (R / "docs/index.html")
if html.exists():
    h = html.read_text(encoding="utf-8")
    h = h.replace('<link rel="stylesheet" href="estilo.css">', "<style>\n" + (R / "docs/estilo.css").read_text(encoding="utf-8") + "</style>")
    h = h.replace('<script type="module" src="app.js"></script>',
        '<script type="application/json" id="dados">' + texto.replace("<", "\\u003c") + "</script>\n<script type=\"module\">\n" + (R / "docs/app.js").read_text(encoding="utf-8") + "</script>")
    (R / "Karaoke.html").write_text(h, encoding="utf-8")
print(len(saida), "músicas |", len(oficial), "artistas")
for g, n in collections.Counter(s["genero"] for s in saida).most_common(): print(f"  {n:5} {g}")
