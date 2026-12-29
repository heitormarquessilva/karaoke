# Catálogo do karaokê

Catálogo do karaokê de casa: 10.575 músicas com o código de cada uma, pesquisa, filtros, lista reduzida com as mais famosas e favoritos.

**Abrir:** https://heitormarquessilva.github.io/karaoke/

## O que tem aqui
- `docs/`: o site. A interface (`index.html`, `estilo.css`, `app.js`) fica separada dos dados (`dados/catalogo.json`).
- `dados/`: o que foi lido do PDF, os gêneros e a lista reduzida.
- `ferramentas/`: os scripts que leem o PDF e montam o catálogo.

Para ver no computador: `python3 -m http.server 8765 --directory docs` e abra http://localhost:8765

## Botão "Ver a letra"
Ao abrir uma música, o site pergunta ao serviço de sugestões do Letras qual é a página dela e usa o endereço só quando título e artista conferem. Se não achar, ou sem internet, o botão abre a pesquisa do Letras.

## Corrigir um gênero
- De um intérprete inteiro: mude a linha dele em `dados/generos.json`.
- De uma música só: em `dados/ajustes.json`, use o código. Exemplo: `{"15448": {"genero": "Samba"}}`. Também aceita `origem`, `titulo` e `artista`.

Depois rode `python3 ferramentas/montar.py`, que refaz `docs/dados/catalogo.json` e também cria `Karaoke.html`, o site inteiro em um arquivo que abre sem internet.

## Trocar o catálogo por um PDF novo
1. `pip install pymupdf`
2. `python3 ferramentas/extrair_pdf.py "novo.pdf"` (confere páginas, códigos e o total impresso no PDF)
3. `python3 ferramentas/montar.py`

Intérpretes que ainda não estão em `generos.json` entram como "Sem classificação".

## Músicas em japonês
Não entram no aplicativo. Para trazê-las de volta, esvazie `IDIOMAS_FORA` em `ferramentas/montar.py` e rode o script. O PDF completo continua em `dados/bruto.json`.

## Lista reduzida (aba Reduzida)
Os códigos ficam em `dados/lista-reduzida.json`. Para incluir ou tirar uma música, mude o código ali e rode `python3 ferramentas/montar.py`.
