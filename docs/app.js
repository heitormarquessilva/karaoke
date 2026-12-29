// Catálogo do karaokê. Os dados ficam em dados/catalogo.json; aqui só há interface.
const $ = id => document.getElementById(id), raiz = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => n.toLocaleString('pt-BR');
const quantas = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
// Sem acento, sem maiúscula, sem pontuação: "Chitãozinho" e "chitaozinho" ficam iguais
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f'`´’.]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- ícones ---------- */
const DES = {
  nota: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.6 6 3.6 9s-.6 6-3.6 9c-3-3-3.6-6-3.6-9S9 6 12 3"/>',
  mic: '<rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7"/>',
  disco: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 6a6 6 0 0 1 6 6"/>',
  az: '<path d="M3 17 6.5 7 10 17M4.2 14h4.6M14 7h6.5L14 17h6.5"/>',
  casa: '<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  cora: '<path d="M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9 2.2C21 15 12 20.5 12 20.5z"/>',
  estrela: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z"/>',
  toca: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>', texto: '<path d="M5 6h14M5 12h14M5 18h9"/>',
  volta: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>',
  brasil: '<g stroke="none"><rect x="1" y="4" width="22" height="16" rx="2.5" fill="#1f9d4d"/><path d="m12 6 8.5 6-8.5 6-8.5-6z" fill="#ffd735"/><circle cx="12" cy="12" r="3.4" fill="#2b4aa8"/></g>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${DES[n]}</svg>`;
$('voltar').innerHTML = ic('volta'); $('apagar').innerHTML = ic('x'); $('lupa').innerHTML = ic('lupa');

/* ---------- dados ---------- */
let M = [], porCod = new Map(), A = new Map(), GEN = [];
const PEQ = new Set('o a os as à às ao aos um uma de da do das dos e em no na nos nas com por pra para the of and to in on for'.split(' '));
const SIGLA = new Set('II III IV VI VII VIII IX XX SOS TV DJ MC CD USA UK YMCA ABC BR RG DNA CEP SP RJ LP BMW'.split(' '));
// O PDF traz os títulos em caixa alta; na tela eles aparecem em maiúsculas e minúsculas.
const tituloBonito = t => t.split(' ').map((p, i, ps) => {
  if (SIGLA.has(p.replace(/[^A-Z]/g, '')) || /^([A-Z]\.){2,}/.test(p)) return p;
  const m = p.toLowerCase();
  return i && i < ps.length - 1 && PEQ.has(m) ? m : m.replace(/(^|[-/(."])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}).join(' ');
const inicial = s => /^[a-z]/.test(s) ? s[0].toUpperCase() : '#';
const colar = s => s.replace(/ /g, '');
const col = new Intl.Collator('pt-BR', { numeric: true });

function preparar(json) {
  M = json.map(m => {
    const t = norm(m.titulo), a = norm(m.artista + ' ' + (m.interpretes || []).join(' '));
    return { ...m, codigo: String(m.codigo), nome: tituloBonito(m.titulo), quem: m.artista.replace(/\s*-?\s*\.\.\.$/, '…'), t, a, chaves: [], bra: m.origem === 'Brasileira' };
  });
  for (const m of M) {
    porCod.set(m.codigo, m);
    for (const nome of m.interpretes || [m.artista]) {
      const k = norm(nome) || nome;
      if (!A.has(k)) A.set(k, { k, nome, musicas: [], letra: inicial(k) });
      if (!m.chaves.includes(k)) { m.chaves.push(k); A.get(k).musicas.push(m); }
    }
  }
  const fimNum = (x, y) => (inicial(x) === '#') - (inicial(y) === '#') || col.compare(x, y); // números depois do Z
  [...M].sort((x, y) => fimNum(x.t, y.t) || col.compare(x.a, y.a)).forEach((m, i) => m.ot = i);
  [...M].sort((x, y) => fimNum(x.a, y.a) || x.ot - y.ot).forEach((m, i) => m.oa = i);
  A = new Map([...A].sort((x, y) => (x[1].letra === '#') - (y[1].letra === '#') || col.compare(x[0], y[0])));
  const c = {}; for (const m of M) c[m.genero] = (c[m.genero] || 0) + 1;
  const fim = g => g === 'Sem classificação' ? 2 : g === 'Outros' ? 1 : 0;
  GEN = Object.keys(c).sort((x, y) => fim(x) - fim(y) || c[y] - c[x]).map(nome => ({ nome, n: c[nome], slug: norm(nome).replace(/ /g, '-') }));
}

/* ---------- favoritos: no aparelho sempre; na conta também, quando a página roda no claude.ai ---------- */
const guarda = {
  ler(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } },
};
let fav = new Set(guarda.ler('karaoke.favoritos', [])), pend = guarda.ler('karaoke.pendentes', null), nuvem = null, enviando = false;
pend ??= Object.fromEntries([...fav].map(c => [c, true]));
const salvarFav = () => { guarda.por('karaoke.favoritos', [...fav]); guarda.por('karaoke.pendentes', pend); };
function favoritar(cod) {
  const v = !fav.has(cod); v ? fav.add(cod) : fav.delete(cod);
  pend[cod] = v; salvarFav(); pintarFav(); enviar();
}
async function enviar() {
  if (!nuvem || enviando) return; enviando = true;
  try {
    for (let c; (c = Object.keys(pend)[0]) !== undefined;) {
      const v = pend[c], d = nuvem.doc(c);
      await (v ? d.set({ codigo: c }) : d.delete());
      if (pend[c] === v) delete pend[c];
      salvarFav();
    }
  } catch { /* fica pendente e vai na próxima */ }
  enviando = false;
}
async function ligarNuvem() {
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user && await user.id(); if (!id) return;
    nuvem = { doc: c => db.doc(`data/users/${id}/${c}`) };
    db.collection('data/users/' + id).onSnapshot(s => {
      if (s.metadata?.fromCache) return;
      const novo = new Set(s.docs.map(d => d.id).filter(c => porCod.has(c)));
      for (const [c, v] of Object.entries(pend)) v ? novo.add(c) : novo.delete(c);
      const mudou = novo.size !== fav.size || [...novo].some(c => !fav.has(c));
      fav = novo; salvarFav(); if (mudou) pintarFav();
    }, () => {});
    enviar();
  } catch { /* segue só com o aparelho */ }
}
function pintarFav() {
  document.querySelectorAll('[data-fav]').forEach(b => {
    const on = fav.has(b.dataset.fav); b.setAttribute('aria-pressed', on);
    const r = b.querySelector('span'); if (r) r.textContent = on ? 'Favoritado' : 'Favoritar';
  });
  document.querySelectorAll('[data-nfav]').forEach(e => e.textContent = quantas(fav.size, 'música', 'músicas'));
  if (atual().v === 'lista' && atual().fav) atualizar();
}

/* ---------- navegação: a trilha guarda cada nível com seus filtros e a posição da rolagem ---------- */
const nova = (v, x = {}) => ({ v, q: '', origem: '', genero: '', artista: '', ordem: '', modo: 'musicas', fav: false, top: false, y: 0, ...x });
let trilha = [nova('inicio')], contador = 0, histOk = true;
const atual = () => trilha[trilha.length - 1];
const slug = e => e.v === 'musica' ? 'musica-' + e.cod : e.v !== 'lista' ? e.v : e.fav ? 'favoritos' : e.top ? 'famosas' : e.artista ? 'artista-' + e.artista.replace(/ /g, '-')
  : e.genero ? 'genero-' + GEN.find(g => g.nome === e.genero)?.slug : e.modo === 'artistas' ? 'artistas' : e.origem ? (e.origem === 'Brasileira' ? 'brasileiras' : 'estrangeiras') : 'musicas';
function lerHash() {
  const h = decodeURIComponent(location.hash.slice(1)), [p] = h.split('-'), r = h.slice(p.length + 1), ini = nova('inicio');
  const L = x => [ini, nova('lista', x)];
  if (h === 'generos') return [ini, nova(h)];
  if (h === 'musicas') return L({}); if (h === 'artistas') return L({ modo: 'artistas' }); if (h === 'favoritos') return L({ fav: true }); if (h === 'famosas') return L({ top: true });
  if (h === 'brasileiras') return L({ origem: 'Brasileira' }); if (h === 'estrangeiras') return L({ origem: 'Estrangeira' });
  if (p === 'musica' && porCod.has(r)) return [ini, nova('musica', { cod: r })];
  if (p === 'genero') { const g = GEN.find(g => g.slug === r); if (g) return L({ genero: g.nome }); }
  if (p === 'artista' && A.has(r.replace(/-/g, ' '))) return L({ artista: r.replace(/-/g, ' ') });
  return [ini];
}
const lembrar = () => { atual().y = scrollY; try { history.replaceState({ trilha, contador }, '', '#' + slug(atual())); } catch { /* limite do navegador */ } };
let tLembrar; const lembrarLogo = () => { clearTimeout(tLembrar); tLembrar = setTimeout(lembrar, 400); };
function ir(nt) {
  clearTimeout(tLembrar); lembrar();
  trilha = nt.map(e => ({ ...e })); atual().n = ++contador;
  try { history.pushState({ trilha, contador }, '', '#' + slug(atual())); } catch { histOk = false; }
  desenhar();
}
const abrir = e => ir([...trilha, e]);
function voltarPara(i) {
  const alvo = trilha[i], d = alvo.n - atual().n;
  if (histOk && d < 0) { lembrar(); history.go(d); } else ir(trilha.slice(0, i + 1));
}
addEventListener('popstate', e => {
  if ($('escolher').open) $('escolher').close();
  if (e.state?.trilha) { trilha = e.state.trilha; contador = Math.max(contador, e.state.contador); } else trilha = lerHash();
  desenhar();
});
addEventListener('pagehide', lembrar);
const nomeDe = e => ({ inicio: 'Início', generos: 'Gêneros' })[e.v] || (e.v === 'musica' ? porCod.get(e.cod).nome
  : e.fav ? 'Meus favoritos' : e.top ? 'Lista reduzida' : e.artista ? A.get(e.artista)?.nome ?? 'Artista' : e.genero || (e.origem ? e.origem + 's' : e.modo === 'artistas' ? 'Artistas' : e.q ? 'Pesquisa' : 'Todas as músicas'));
const trilhaHtml = () => trilha.length < 2 ? '' : `<nav class="trilha" aria-label="Você está em">${trilha.map((e, i) =>
  i < trilha.length - 1 ? `<button type="button" data-nivel="${i}">${esc(nomeDe(e))}</button><span aria-hidden="true">›</span>` : `<span>${esc(nomeDe(e))}</span>`).join('')}</nav>`;

/* ---------- pesquisa e filtros ---------- */
// O campo do topo procura no catálogo todo; dentro de uma seção (Brasileiras, um gênero, favoritos…) há um campo só dela.
const secao = e => e.v !== 'lista' ? '' : e.modo === 'artistas' ? 'Pesquisar artista…' : e.artista ? `Pesquisar em ${A.get(e.artista)?.nome}…` : e.genero ? `Pesquisar em ${e.genero}…`
  : e.fav ? 'Pesquisar nos favoritos…' : e.top ? 'Pesquisar na lista reduzida…' : e.origem ? `Pesquisar nas ${e.origem.toLowerCase()}s…` : '';
const campoBusca = (id, dica) => `<label class="busca secao" id="c${id}"><span>${ic('lupa')}</span><input id="${id}" type="search" placeholder="${esc(dica)}" aria-label="${esc(dica)}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button class="apagar" type="button" data-apagar="${id}" aria-label="Apagar pesquisa" hidden>${ic('x')}</button></label>`;
function porBusca(id, v) { if ($(id).value !== v) $(id).value = v; const x = id === 'q' ? $('apagar') : $('c' + id).querySelector('button'); x.hidden = !v; }
function sincronizar(e) { // mostra a pesquisa atual no campo certo
  const s = secao(e); porBusca('q', s ? '' : e.q);
  if (!$('qs')) return;
  $('cqs').hidden = !s; $('qs').placeholder = s; $('qs').setAttribute('aria-label', s); porBusca('qs', s ? e.q : '');
}
function casa(e) { // devolve função (música) => nota de relevância, ou 9 se não combina
  const q = norm(e.q); if (!q) return () => 0;
  const ps = q.split(' ');
  return m => {
    if (m.codigo === q) return 0;
    for (const p of ps) if (!m.t.includes(p) && !m.a.includes(p) && !(/^\d+$/.test(p) && m.codigo.startsWith(p))) return 9;
    return m.t === q ? 1 : m.a === q ? 2 : m.t.startsWith(q) ? 3 : m.a.startsWith(q) ? 4 : (' ' + m.t).includes(' ' + q) ? 5 : (' ' + m.a).includes(' ' + q) ? 6 : 7;
  };
}
function filtrar(e) {
  const base = e.artista ? A.get(e.artista)?.musicas ?? [] : M, nota = casa(e.modo === 'artistas' ? { q: '' } : e), gen = {};
  let out = [];
  const passar = f => { for (const m of base) {
    if (e.fav && !fav.has(m.codigo) || e.top && !m.famosa || e.origem && m.origem !== e.origem) continue;
    const n = f(m); if (n === 9) continue;
    gen[m.genero] = (gen[m.genero] || 0) + 1;
    if (!e.genero || m.genero === e.genero) { m.nota = n; out.push(m); }
  } };
  passar(nota);
  const junto = colar(norm(e.q)); // "acdc" também encontra "AC-DC"
  if (!out.length && junto.length > 2 && e.modo !== 'artistas') passar(m => colar(m.t).includes(junto) || colar(m.a).includes(junto) ? 8 : 9);
  const o = e.ordem || (e.q ? 'rel' : 't');
  const cmp = { t: (x, y) => x.ot - y.ot, tz: (x, y) => y.ot - x.ot, a: (x, y) => x.oa - y.oa, az: (x, y) => y.oa - x.oa, rel: (x, y) => x.nota - y.nota || x.ot - y.ot }[o];
  return { musicas: out.sort(cmp), gen };
}
function artistasDe(musicas, q) {
  const c = new Map(); for (const m of musicas) for (const k of m.chaves) c.set(k, (c.get(k) || 0) + 1);
  const ps = norm(q || '').split(' ').filter(Boolean), out = [];
  for (const a of A.values()) if (c.has(a.k) && (ps.every(p => a.k.includes(p)) || colar(a.k).includes(ps.join('')))) out.push({ ...a, n: c.get(a.k) });
  return out;
}

/* ---------- lista virtual: só as linhas visíveis existem na página ---------- */
const V = { linhas: [], el: null };
const rem = () => parseFloat(getComputedStyle(raiz).fontSize);
function montarLista(el, itens, tpl, altRem, larguraRem, letra) {
  const r = rem(), cols = Math.max(1, Math.floor((el.clientWidth + .75 * r) / (larguraRem * r))), linhas = [];
  if (letra) { let l, linha; for (const i of itens) {
    if (letra(i) !== l) { l = letra(i); linhas.push({ letra: l }); linha = null; }
    if (!linha || linha.length === cols) linhas.push(linha = []);
    linha.push(i);
  } } else for (let i = 0; i < itens.length; i += cols) linhas.push(itens.slice(i, i + cols));
  Object.assign(V, { el, itens, tpl, altRem, larguraRem, letra, cols, linhas, h: Math.round(altRem * r), de: -1, ate: -1 });
  el.style.height = linhas.length * V.h + 'px';
  el.innerHTML = `<div class="janela" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:${V.h}px"></div>`;
  pintarLista();
}
function pintarLista() {
  if (!V.el?.isConnected) return;
  const topo = -V.el.getBoundingClientRect().top, a = Math.max(0, Math.floor(topo / V.h)), b = Math.min(V.linhas.length, Math.ceil((topo + innerHeight) / V.h));
  if (a >= V.de && b <= V.ate && V.de >= 0) return;
  V.de = Math.max(0, a - 8); V.ate = Math.min(V.linhas.length, Math.max(b, a) + 8);
  const j = V.el.firstElementChild, foco = j.contains(document.activeElement) && document.activeElement.dataset, ch = foco && Object.keys(foco)[0];
  j.style.transform = `translateY(${V.de * V.h}px)`;
  j.innerHTML = V.linhas.slice(V.de, V.ate).map(l => l.letra ? `<div class="letra">${l.letra}</div>` : l.map(V.tpl).join('') + (l.length < V.cols ? `<span style="grid-column:span ${V.cols - l.length}"></span>` : '')).join('');
  if (ch) [...j.querySelectorAll(`[data-${ch}]`)].find(x => x.dataset[ch] === foco[ch])?.focus({ preventScroll: true });
}
let quadro = 0; addEventListener('scroll', () => { quadro ||= requestAnimationFrame(() => { quadro = 0; pintarLista(); marcarLetra(); lembrarLogo(); }); }, { passive: true });
let larg = innerWidth; const refazer = () => { if (V.el?.isConnected) atualizar(); };
addEventListener('resize', () => { if (innerWidth !== larg) { larg = innerWidth; refazer(); } else pintarLista(); });
document.fonts?.ready.then(() => refazer());

/* ---------- peças ---------- */
const cartao = m => `<div class="musica"><button class="abrir" type="button" data-cod="${esc(m.codigo)}"><span class="txt"><b>${esc(m.nome)}</b><i>${esc(m.quem)}</i><small>${esc(m.genero)}</small></span></button>`
  + `<button class="coracao" type="button" data-fav="${esc(m.codigo)}" aria-pressed="${fav.has(m.codigo)}" aria-label="Favoritar ${esc(m.nome)}">${ic('cora')}</button></div>`;
const cartaoArtista = a => `<button class="artista" type="button" data-artista="${esc(a.k)}"><b>${esc(a.nome)}</b><span>${quantas(a.n, 'música', 'músicas')}</span></button>`;
const bloco = (acao, icone, nome, sub, forte) => `<button class="bloco${forte ? ' forte' : ''}" type="button" data-ir="${acao}">${icone ? ic(icone) : ''}<b>${esc(nome)}</b><span>${esc(sub)}</span></button>`;
const fichaGen = g => `<button class="ficha" type="button" data-genero="${esc(g.nome)}">${esc(g.nome)} <small>${num(g.n)}</small></button>`;

const DESTINOS = {
  inicio: () => nova('inicio'), musicas: () => nova('lista'), artistas: () => nova('lista', { modo: 'artistas' }), generos: () => nova('generos'),
  favoritos: () => nova('lista', { fav: true }), famosas: () => nova('lista', { top: true }), brasileiras: () => nova('lista', { origem: 'Brasileira' }), estrangeiras: () => nova('lista', { origem: 'Estrangeira' }),
};
const ABAS = [['inicio', 'casa', 'Início'], ['famosas', 'estrela', '<span class="curto">Reduzida</span><span class="longo">Lista reduzida</span>'], ['musicas', 'nota', 'Músicas'], ['artistas', 'mic', 'Artistas'], ['generos', 'disco', 'Gêneros'], ['favoritos', 'cora', 'Favoritos']];
$('abas').innerHTML = ABAS.map(([a, i, n]) => `<button type="button" data-aba="${a}">${ic(i)}${n}</button>`).join('');

const MIC = `<svg viewBox="0 0 520 420" aria-hidden="true"><circle cx="295" cy="112" r="72"/><path d="M349 64c-36 8-88 58-102 102M318 44c-36 12-80 54-94 92M364 92c-30 6-82 56-90 92"/><path d="M358 148 334 174M370 160 341 187M358 148 370 160"/><path d="M357 172 486 312M340 186 458 335M486 312c8 12-14 34-28 23"/><path d="M398 236l-13 11"/><path d="M474 328c30 34 10 62-34 52s-96-22-140 30"/></svg>`;

/* ---------- letra: acha a página exata da música no Letras ---------- */
// O Letras devolve sugestões com o endereço de cada música. O link só é usado quando título e
// artista conferem; sem isso, o botão continua abrindo a pesquisa.
const semSobra = s => s.replace(/\([^)]*(\)|$)/g, ' ').replace(/\s*(…|\.\.\.)$/, '');
const junta = s => colar(norm(s.replace(/&/g, ' e ')));
const quase = (a, b) => { // até 2 letras de diferença em títulos longos
  if (Math.abs(a.length - b.length) > 2 || Math.min(a.length, b.length) < 9) return false;
  let l = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] !== b[j - 1])); l = n; }
  return l[b.length] <= 2;
};
const VAZIAS = new Set('a o e os as the and da do de das dos turma banda grupo'.split(' '));
const pedacos = s => norm(s.replace(/&/g, ' e ')).split(' ').filter(p => p && !VAZIAS.has(p));
const mesmoArtista = (a, b) => {
  if (junta(a) === junta(b)) return true;
  const x = pedacos(a), y = pedacos(b), [menor, maior] = x.length < y.length ? [x, y] : [y, x];
  return menor.length > 0 && menor.every(p => maior.includes(p));
};
const cantores = m => { // nomes completos primeiro; o que o PDF cortou perde o último pedaço
  const ns = (m.interpretes || m.artista.split(/\s+-\s+/)).map(n => {
    const cortado = /(…|\.\.\.)$/.test(n), l = semSobra(n).trim();
    return cortado && l.includes(' ') ? l.replace(/\s+\S*$/, '').replace(/\s+(e|&)$/, '') : l;
  });
  return [...new Set(ns.filter(n => norm(n)))];
};
function escolherLetra(m, docs) {
  const cortado = m.titulo.length >= 29, t = junta(semSobra(m.titulo)), nomes = cantores(m);
  let melhor = null, nota = 0;
  for (const d of docs) {
    if (d.t !== '2' || !d.dns || !d.url) continue;
    const c = junta(semSobra(d.txt)), partes = d.txt.split(/\s*[/(]\s*|\s+-\s+/).map(junta);
    let n = c === t || junta(d.txt) === junta(m.titulo) ? 40 : partes.includes(t) ? 30 : cortado && t.length > 11 && c.startsWith(t) ? 25 : quase(c, t) ? 20 : 0;
    if (!n || !t) continue;
    if (nomes.some(a => mesmoArtista(a, d.art))) n += 8; else if (nomes.some(a => mesmoArtista(a, (d.extra_txt || '').replace(/^\(?(part|feat)\.?/i, '')))) n += 4; else continue;
    if (!d.extra_txt) n += 2;
    if (n > nota) { nota = n; melhor = d; }
  }
  return melhor && `https://www.letras.mus.br/${encodeURIComponent(melhor.dns)}/${encodeURIComponent(melhor.url)}/`;
}
const letraDireta = new Map(); // código → promessa com o endereço, ou null
async function procurarLetra(m) {
  const t = semSobra(m.titulo).trim() || m.titulo, nomes = cantores(m);
  const base = m.titulo.length >= 29 && t.includes(' ') ? t.replace(/\s+\S*$/, '') : t; // título cortado no PDF
  for (const q of new Set([...nomes.slice(0, 3).map(n => `${t} ${n}`), ...(base !== t ? nomes.slice(0, 1).map(n => `${base} ${n}`) : []), t])) {
    const r = await fetch('https://solr.sscdn.co/letras/m1/?wt=json&q=' + encodeURIComponent(q), { signal: AbortSignal.timeout(4000), referrerPolicy: 'no-referrer' });
    const x = await r.text(), achou = escolherLetra(m, JSON.parse(x.slice(x.indexOf('(') + 1, x.lastIndexOf(')'))).response.docs);
    if (achou) return achou;
  }
  return null;
}
function acharLetra(m) {
  if (!letraDireta.has(m.codigo)) letraDireta.set(m.codigo, procurarLetra(m).catch(() => { letraDireta.delete(m.codigo); return null; }));
  return letraDireta.get(m.codigo);
}
// Procura assim que a música abre, para o link já estar pronto na hora do toque
function prepararLetra(cod) {
  const a = document.querySelector('[data-letra-de]'); if (!a) return;
  a.dataset.espera = '1';
  acharLetra(porCod.get(cod)).then(u => { if (u) a.href = u; delete a.dataset.espera; });
}
document.addEventListener('click', ev => {
  const a = ev.target.closest?.('[data-letra-de][data-espera]'); if (!a) return;
  // Tocou antes de a busca terminar: abre a aba já e manda para a música quando o endereço chegar
  const aba = open('', '_blank'); if (!aba) return;
  ev.preventDefault(); aba.opener = null;
  Promise.race([acharLetra(porCod.get(a.dataset.letraDe)), new Promise(r => setTimeout(r, 4000))]).then(u => { aba.location.replace(u || a.href); });
});

/* ---------- telas ---------- */
let letrasPos = {};
const telas = {
  inicio() {
    const br = M.filter(m => m.bra).length;
    return `<section class="palco">${MIC}<h1>O que vamos cantar hoje?</h1><p>${num(M.length)} músicas no catálogo</p></section>
    <section class="faixa"><div class="grade oito">${bloco('famosas', 'estrela', 'Lista reduzida', num(M.filter(m => m.famosa).length) + ' mais famosas', true)}${bloco('musicas', 'nota', 'Todas as músicas', num(M.length))}${bloco('brasileiras', 'brasil', 'Brasileiras', num(br))}${bloco('estrangeiras', 'globo', 'Estrangeiras', num(M.length - br))}
    ${bloco('artistas', 'mic', 'Artistas', num(A.size))}${bloco('generos', 'disco', 'Gêneros musicais', num(GEN.length - 1))}
    <button class="bloco" type="button" data-ir="favoritos">${ic('cora')}<b>Meus favoritos</b><span data-nfav>${quantas(fav.size, 'música', 'músicas')}</span></button></div></section>
    <section class="faixa"><h2>Gêneros com mais músicas</h2><div class="fichas">${GEN.slice(0, 12).map(fichaGen).join('')}</div></section>`;
  },
  generos() {
    const br = {}; for (const m of M) if (m.bra) br[m.genero] = (br[m.genero] || 0) + 1;
    return `<div class="cabeca">${trilhaHtml()}<h1>Gêneros musicais</h1><p class="aviso">O PDF não informa o gênero. Esta divisão foi feita pelo intérprete de cada música.</p>${campoBusca('qg', 'Pesquisar gênero…')}<p class="aviso" id="semgen" hidden>Nenhum gênero com esse nome.</p></div>
    <section class="faixa"><div class="grade gen">${GEN.map(g => { const b = br[g.nome] || 0;
      return `<button class="bloco" type="button" data-genero="${esc(g.nome)}"><b>${esc(g.nome)}</b><span>${quantas(g.n, 'música', 'músicas')}</span><span>${b === g.n ? 'Brasileiras' : !b ? 'Estrangeiras' : `${num(b)} brasileiras`}</span></button>`; }).join('')}</div></section>`;
  },
  musica(e) {
    const m = porCod.get(e.cod), IDI = { BRA: 'português', EUA: 'inglês', ITA: 'italiano', ESP: 'espanhol', FRA: 'francês' };
    const busca = encodeURIComponent(`${m.nome} ${m.quem.replace('…', '')}`);
    const outras = M.filter(x => x !== m && x.t === m.t), dele = A.get(m.chaves[0]).musicas.filter(x => x !== m && x.t !== m.t).sort((x, y) => x.ot - y.ot);
    return `<section class="ficha-musica">${trilhaHtml()}<h1>${esc(m.nome)}</h1>
    <div class="quem">${m.chaves.map(k => `<button class="ficha" type="button" data-artista="${esc(k)}">${ic('mic')}${esc(A.get(k).nome)}</button>`).join('')}
    <button class="ficha" type="button" data-genero="${esc(m.genero)}">${ic('disco')}${esc(m.genero)}</button><button class="ficha" type="button" data-ir="${m.bra ? 'brasileiras' : 'estrangeiras'}">${ic(m.bra ? 'brasil' : 'globo')}${m.origem}</button></div>
    <div class="lembrar"><div class="numero"><span class="rot">Código no videokê</span><strong>${esc(m.codigo)}</strong></div>
    ${m.inicio ? `<div><p>Letra reduzida</p><p class="verso"><span class="canta">${esc(m.inicio)}</span></p></div>` : ''}</div>
    <div class="acoes"><a class="grande" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${busca}">${ic('toca')}Ouvir no YouTube</a><a class="grande" target="_blank" rel="noopener" data-letra-de="${esc(m.codigo)}" href="https://www.letras.mus.br/?q=${busca}">${ic('texto')}Ver a letra</a><button class="grande" type="button" data-fav="${esc(m.codigo)}" aria-pressed="${fav.has(m.codigo)}">${ic('cora')}<span>${fav.has(m.codigo) ? 'Favoritado' : 'Favoritar'}</span></button></div>
    <p class="dados">Cantada em ${IDI[m.idioma] || esc(m.idioma)}.${m.chaves.length > 1 || norm(m.artista) !== m.chaves[0] ? ` No PDF: ${esc(m.artista)}.` : ''}</p></section>
    ${outras.length ? `<section class="faixa"><h2>Outras músicas com este título</h2><div class="estatica">${outras.slice(0, 12).map(cartao).join('')}</div></section>` : ''}
    ${dele.length ? `<section class="faixa"><h2>Mais de ${esc(A.get(m.chaves[0]).nome)}</h2><div class="estatica">${dele.slice(0, 9).map(cartao).join('')}</div>${dele.length > 9 ? `<button class="ficha" type="button" data-artista="${esc(m.chaves[0])}">Ver todas as ${num(A.get(m.chaves[0]).musicas.length)}</button>` : ''}</section>` : ''}`;
  },
  lista: () => `<div class="cabeca"><div id="titulo"></div>${campoBusca('qs', '')}<div class="filtros" id="filtros"></div></div><div class="letras" id="letras" role="group" aria-label="Ir para a letra"></div><div class="lista" id="lista"></div><div class="vazio" id="vazio"></div>`,
};
const ORDENS = [['t', 'Música A → Z'], ['tz', 'Música Z → A'], ['a', 'Artista A → Z'], ['az', 'Artista Z → A']];
const temFiltro = e => e.origem || e.genero || e.artista || e.q;
function atualizar() { // refaz cabeçalho, contador e resultados da lista atual
  const e = atual(); if (e.v !== 'lista') return;
  const { musicas, gen } = filtrar(e), art = e.modo === 'artistas', itens = art ? artistasDe(musicas, e.q) : musicas;
  if (art && e.ordem.endsWith('z')) itens.reverse();
  const filtrado = temFiltro(e), focado = document.activeElement?.id;
  const conta = art ? quantas(itens.length, 'artista', 'artistas') : quantas(itens.length, 'música', 'músicas') + (filtrado ? (itens.length === 1 ? ' encontrada' : ' encontradas') : '');
  const gs = GEN.filter(g => gen[g.nome] || g.nome === e.genero);
  const ords = art ? [['t', 'Artista A → Z'], ['tz', 'Artista Z → A']] : e.q ? [['rel', 'Mais relevantes'], ...ORDENS] : ORDENS, ord = e.ordem || (e.q && !art ? 'rel' : 't');
  $('titulo').innerHTML = `${trilhaHtml()}<div class="linha"><h1>${esc(nomeDe(e))}</h1><p class="conta" role="status">${conta}${e.q ? ` para “${esc(e.q)}”` : ''}</p></div>`;
  sincronizar(e);
  $('filtros').innerHTML = `<div class="seg" role="group" aria-label="Origem">${[['', 'Todas'], ['Brasileira', e.top ? 'Em português' : 'Brasileiras'], ['Estrangeira', e.top ? 'Em inglês' : 'Estrangeiras']].map(([v, n], i) => `<button type="button" id="o${i}" data-origem="${v}" aria-pressed="${e.origem === v}">${n}</button>`).join('')}</div>
  <label class="campo ${e.genero ? 'on' : ''}"><small>Gênero</small><select id="fg"><option value="">Todos</option>${gs.map(g => `<option value="${esc(g.nome)}" ${g.nome === e.genero ? 'selected' : ''}>${esc(g.nome)} (${num(gen[g.nome] || 0)})</option>`).join('')}</select><span>&nbsp;</span></label>
  ${art ? '' : `<button class="campo ${e.artista ? 'on' : ''}" type="button" id="fa"><small>Artista</small><span>${esc(e.artista ? A.get(e.artista)?.nome : 'Todos')}</span></button>`}
  <label class="campo"><small>Ordenar por</small><select id="fo">${ords.map(([v, n]) => `<option value="${v}" ${v === ord ? 'selected' : ''}>${n}</option>`).join('')}</select><span>&nbsp;</span></label>
  ${e.artista || e.top ? '' : `<button class="campo" type="button" id="fm"><small>Trocar para</small><span>${art ? 'Músicas' : 'Artistas'}</span></button>`}
  ${temFiltro(e) ? '<button class="limpar" type="button" id="limpar">Limpar filtros</button>' : ''}`;
  if (focado && focado !== 'q' && focado !== 'qs') $(focado)?.focus({ preventScroll: true });
  const porA = ord[0] === 'a', letraDe = art ? a => a.letra : m => inicial(porA ? m.a : m.t);
  letrasPos = {}; const comLetras = ord !== 'rel' && itens.length > 60;
  montarLista($('lista'), itens, art ? cartaoArtista : cartao, art ? 4 : 6, art ? 17 : 21, art && comLetras ? letraDe : null);
  if (comLetras) V.linhas.forEach((l, i) => { const k = l.letra || letraDe(l[0]); letrasPos[k] ??= i; });
  // a letra pode começar no meio de uma linha com várias colunas
  if (comLetras && !art) itens.forEach((m, i) => { const k = letraDe(m); if (letrasPos[k] === undefined || letrasPos[k] > Math.floor(i / V.cols)) letrasPos[k] = Math.floor(i / V.cols); });
  const ls = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#']; if (/z$/.test(ord)) ls.reverse();
  $('letras').hidden = !comLetras;
  $('letras').innerHTML = comLetras ? ls.map(l => `<button type="button" data-letra="${l}" ${letrasPos[l] === undefined ? 'disabled' : ''}>${l}</button>`).join('') : '';
  $('vazio').hidden = itens.length > 0;
  $('vazio').innerHTML = itens.length ? '' : e.fav && !temFiltro(e) ? '<p>Nenhuma música favoritada ainda. Toque no coração de uma música para guardá-la aqui.</p><button class="grande" type="button" data-ir="musicas">Escolher músicas</button>'
    : `<p>Nada encontrado com esses filtros. Confira a grafia ou tente só uma parte do nome.</p>${e.q && (e.fav || e.top || e.genero || e.origem || e.artista || art) ? '<button class="grande" type="button" id="tudo">Pesquisar em todas as músicas</button>' : ''}`;
  marcarLetra();
}
let letraAgora;
function marcarLetra() {
  if (!$('letras') || $('letras').hidden || !V.linhas.length) return;
  const i = Math.max(0, Math.min(V.linhas.length - 1, Math.round((linhaTopo() - V.el.getBoundingClientRect().top) / V.h)));
  let l; for (const [k, p] of Object.entries(letrasPos)) if (p <= i && (l === undefined || p >= letrasPos[l])) l = k;
  const b = $('letras').querySelector(`[data-letra="${l}"]`), ant = $('letras').querySelector('[aria-current]');
  if (b === ant) return; ant?.removeAttribute('aria-current');
  if (b) { b.setAttribute('aria-current', 'true'); $('letras').scrollTo({ left: b.offsetLeft - $('letras').clientWidth / 2 + b.offsetWidth / 2 }); }
}
const linhaTopo = () => $('topo').offsetHeight + ($('letras').hidden ? 0 : $('letras').offsetHeight) + 8;
const irLetra = l => { if (letrasPos[l] !== undefined) scrollTo(0, V.el.getBoundingClientRect().top + scrollY + letrasPos[l] * V.h - linhaTopo()); pintarLista(); marcarLetra(); };

function desenhar() {
  if (!telas[atual().v]) trilha = [nova('inicio')]; // tela que não existe mais, guardada no histórico
  const e = atual(); V.el = null;
  $('tela').innerHTML = telas[e.v](e); if (e.v === 'musica') prepararLetra(e.cod); $('voltar').hidden = trilha.length < 2;
  sincronizar(e);
  if (e.v === 'lista') atualizar();
  const aba = e.v === 'inicio' ? 'inicio' : [...trilha].reverse().map(x => x.v === 'generos' ? 'generos' : x.v !== 'lista' ? '' : x.fav ? 'favoritos' : x.top ? 'famosas' : x.modo === 'artistas' ? 'artistas' : '').find(Boolean) || 'musicas';
  document.querySelectorAll('[data-aba]').forEach(b => b.dataset.aba === aba ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, e.y); pintarLista();
  marcarLetra(); document.title = e.v === 'inicio' ? 'Catálogo do karaokê' : nomeDe(e) + ' · Catálogo do karaokê';
}

/* ---------- ações ---------- */
const mudar = x => { Object.assign(atual(), x); atualizar(); const alvo = $('tela').offsetTop - $('topo').offsetHeight; if (scrollY > Math.max(0, alvo)) scrollTo(0, Math.max(0, alvo)); pintarLista(); lembrarLogo(); };
let tQ; $('q').addEventListener('input', () => {
  const q = $('q').value; $('apagar').hidden = !q; clearTimeout(tQ);
  tQ = setTimeout(() => {
    const e = atual();
    if (e.v === 'lista' && !secao(e)) { if (!q && e.auto) return voltarPara(trilha.length - 2); mudar({ q, ordem: e.ordem === 'rel' ? '' : e.ordem }); }
    else if (q) abrir(nova('lista', { q, auto: true }));
  }, 70);
});
let tS; document.addEventListener('input', ev => {
  const { id, value: q } = ev.target;
  if (id === 'qs') { $('cqs').querySelector('button').hidden = !q; const de = atual(); clearTimeout(tS); tS = setTimeout(() => { if (atual() === de) mudar({ q, ordem: de.ordem === 'rel' ? '' : de.ordem }); }, 70); }
  if (id === 'qg') {
    $('cqg').querySelector('button').hidden = !q; let n = 0;
    document.querySelectorAll('.gen .bloco').forEach(b => { b.hidden = !norm(b.dataset.genero).includes(norm(q)); n += !b.hidden; });
    $('semgen').hidden = n > 0;
  }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ['q', 'qs', 'qg'].includes(ev.target.id)) ev.target.blur(); });
$('apagar').onclick = () => { $('q').value = ''; $('q').dispatchEvent(new Event('input')); $('q').focus(); };
$('voltar').onclick = () => voltarPara(trilha.length - 2);
const ligarTv = v => { raiz.classList.toggle('tv', v); $('tv').setAttribute('aria-pressed', v); };
ligarTv(guarda.ler('karaoke.tv', false));
$('tv').onclick = () => { const v = !raiz.classList.contains('tv'); ligarTv(v); guarda.por('karaoke.tv', v); refazer(); };

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.apagar) { const c = $(d.apagar); c.value = ''; c.dispatchEvent(new Event('input', { bubbles: true })); c.focus(); }
  else if (d.fav) favoritar(d.fav);
  else if (d.cod) abrir(nova('musica', { cod: d.cod }));
  else if (d.escolha !== undefined) { $('escolher').close(); mudar({ artista: d.escolha }); }
  else if (d.artista) { const i = trilha.findIndex(e => e.v === 'lista' && e.artista === d.artista); i >= 0 && i < trilha.length - 1 ? voltarPara(i) : abrir(nova('lista', { artista: d.artista })); }
  else if (d.genero) { const i = trilha.findIndex(e => e.v === 'lista' && e.genero === d.genero && !e.artista); i >= 0 && i < trilha.length - 1 ? voltarPara(i) : abrir(nova('lista', { genero: d.genero })); }
  else if (d.origem !== undefined) mudar({ origem: d.origem });
  else if (d.nivel) voltarPara(+d.nivel);
  else if (d.letra) irLetra(d.letra);
  else if (d.ir) abrir(DESTINOS[d.ir]());
  else if (d.aba) ir(d.aba === 'inicio' ? [nova('inicio')] : [nova('inicio'), DESTINOS[d.aba]()]);
  else if (b.id === 'limpar') { $('q').value = ''; mudar({ q: '', origem: '', genero: '', artista: '', ordem: '', auto: false }); }
  else if (b.id === 'tudo') ir([nova('inicio'), nova('lista', { q: atual().q })]);
  else if (b.id === 'fm') mudar({ modo: atual().modo === 'artistas' ? 'musicas' : 'artistas', ordem: '' });
  else if (b.id === 'fa') { $('qa').value = ''; opcoes(); $('escolher').showModal(); $('qa').focus(); }
  else if (b.id === 'fechar') $('escolher').close();
});
document.addEventListener('change', ev => {
  if (ev.target.id === 'fg') mudar({ genero: ev.target.value });
  if (ev.target.id === 'fo') mudar({ ordem: ev.target.value });
});
let deQuem = [];
function opcoes() {
  if (!$('qa').value) deQuem = filtrar({ ...atual(), artista: '' }).musicas;
  const q = norm($('qa').value), as = artistasDe(deQuem, q).sort((x, y) => y.k.startsWith(q) - x.k.startsWith(q));
  $('opcoes').innerHTML = `<button type="button" data-escolha="">Todos os artistas</button>${as.slice(0, 80).map(a => `<button type="button" data-escolha="${esc(a.k)}">${esc(a.nome)}<span>${num(a.n)}</span></button>`).join('')}${as.length > 80 ? `<p>Mais ${num(as.length - 80)} artistas. Digite o nome para encontrar.</p>` : ''}`;
}
$('qa').addEventListener('input', opcoes);

/* ---------- setas do teclado ou do controle da TV ---------- */
addEventListener('keydown', ev => {
  const f = document.activeElement, texto = f?.matches?.('input'), dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key];
  if (ev.key === 'Enter' && f?.matches?.('select')) { try { f.showPicker(); ev.preventDefault(); } catch { /* navegador antigo */ } return; }
  if (['Escape', 'Backspace', 'GoBack', 'BrowserBack'].includes(ev.key) && !texto && !$('escolher').open && trilha.length > 1) { ev.preventDefault(); return voltarPara(trilha.length - 2); }
  if (!dir || ev.altKey || ev.ctrlKey || ev.metaKey || texto && dir[0]) return;
  const [dx, dy] = dir, area = $('escolher').open ? $('escolher') : document, r = f && f !== document.body && f.id !== 'tela' ? f.getBoundingClientRect() : { left: 0, right: innerWidth, top: 0, bottom: 0, width: innerWidth, height: 0 };
  let melhor, menor = Infinity;
  for (const x of area.querySelectorAll('button:not(:disabled),input,select,a[href]')) {
    if (x === f) continue; const s = x.getBoundingClientRect(); if (!s.width) continue;
    const longe = dx ? (dx > 0 ? s.left - r.right : r.left - s.right) : dy > 0 ? s.top - r.bottom : r.top - s.bottom; if (longe < -4) continue;
    const lado = dx ? Math.max(0, s.top - r.bottom, r.top - s.bottom) : Math.max(0, s.left - r.right, r.left - s.right);
    if (dx && lado > 0) continue;
    const nota = Math.max(0, longe) + lado * 3 + Math.abs(dx ? s.top - r.top : s.left - r.left) * .05; if (nota < menor) { menor = nota; melhor = x; }
  }
  if (melhor) { ev.preventDefault(); melhor.focus({ preventScroll: true }); if (!melhor.closest('#topo,#letras') && !(innerWidth < 800 && melhor.closest('#abas'))) melhor.scrollIntoView({ block: 'center' }); }
});

/* ---------- início ---------- */
async function carregar() {
  if ($('dados')) return JSON.parse($('dados').textContent);
  const r = await fetch('dados/catalogo.json'); if (!r.ok) throw new Error(r.status);
  const partes = [], leitor = r.body.getReader(); let n = 0;
  for (let p; !(p = await leitor.read()).done;) { partes.push(p.value); n += p.value.length; $('prog').textContent = (n / 1e6).toFixed(1).replace('.', ',') + ' MB'; }
  return JSON.parse(await new Blob(partes).text());
}
const comecar = async antes => {
  try { preparar(await carregar()); } catch (e) { console.error(e); $('tela').innerHTML = '<p class="carregando">Não foi possível abrir o catálogo. Confira a conexão e recarregue a página.</p>'; return; }
  fav = new Set([...fav].filter(c => porCod.has(c))); // ignora músicas que saíram do catálogo
  try { history.scrollRestoration = 'manual'; } catch { /* ok */ }
  const s = antes?.trilha ? antes : history.state?.trilha ? history.state : null;
  if (s) { trilha = s.trilha; contador = s.contador || 0; } else trilha = lerHash();
  if (trilha.some(e => e.v === 'musica' && !porCod.has(e.cod) || e.artista && !A.has(e.artista))) trilha = [nova('inicio')];
  atual().n ??= contador; const digitado = $('q').value; desenhar(); lembrar();
  if (digitado && !atual().q) { $('q').value = digitado; $('q').dispatchEvent(new Event('input')); }
  ligarNuvem();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => { atual().y = scrollY; return { trilha, contador }; });
hot?.ready ? hot.ready(comecar) : comecar(hot?.data);
