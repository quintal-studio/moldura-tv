/* Os filmes e séries (app/titulos.js) com respostas de mentira. node testes/test_titulos.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '../app/titulos.js'), 'utf8');
const APPS = [{id: 'n', nome: 'Netflix'}, {id: 'a', nome: 'Apple TV'}];
const O = {idioma: 'pt', pais: 'BR', chave: '', filme: 'Filme', serie: 'Série'};

/** Roda uma busca; responder(url) devolve o JSON ou null (sem rede). */
function buscar(o, responder, guardado = {}) {
  const pedidos = [];
  function X() {}
  X.prototype.open = function (m, url) { this.url = url; };
  X.prototype.send = function () {
    pedidos.push(this.url);
    const r = responder(this.url);
    setTimeout(() => { if (r === null) this.onerror(); else { this.status = 200; this.responseText = JSON.stringify(r); this.onload(); } });
  };
  const caixa = {XMLHttpRequest: X, setTimeout: (f) => setTimeout(f), localStorage: {getItem: (k) => guardado[k] || null, setItem: (k, v) => { guardado[k] = v; }}};
  vm.runInNewContext(fonte + ';this.T = Titulos', caixa);
  return new Promise((ok) => caixa.T.carregar(o, APPS, (t, pronto) => { if (pronto) setTimeout(() => ok({t: JSON.parse(JSON.stringify(t)), pedidos, guardado}), 30); }));
}

const poster = 'https://static.tvmaze.com/uploads/images/original_untouched/1/1.jpg';
const show = (id, nome, canal, mais) => ({_embedded: {show: {id, name: nome, type: 'Scripted', weight: id, genres: ['Crime'], webChannel: {name: canal}, image: {original: poster}, ...mais}}});
function semChave(url) {
  if (/itunes/.test(url)) return {feed: {entry: [{'im:name': {label: 'Duna'}, id: {attributes: {'im:id': '9'}}, 'im:image': [{label: 'https://is1-ssl.mzstatic.com/image/thumb/x.jpg/115x170bb.png'}],
    category: {attributes: {label: 'Ficção científica'}}, 'im:releaseDate': {label: '2021-10-01'}, summary: {label: 'Areia.'}}, {quebrado: true}]}};
  if (/schedule/.test(url)) return [show(1, 'Uma', 'Netflix'), show(2, 'Duas', 'Hulu'), show(3, 'Tres', 'Netflix', {type: 'News'}), show(4, 'Quatro', 'Apple TV')];
  if (/images/.test(url)) return [{type: 'background', resolutions: {original: {url: 'https://mau.exemplo/x.jpg', width: 1920, height: 1080}}}, {type: 'background', resolutions: {original: {url: poster, width: 1600, height: 900}}}];
}

(async () => {
  let r = await buscar(O, semChave);
  assert.deepEqual(r.t.series.map((s) => s.titulo), ['Quatro', 'Uma']);   // só dos apps instalados, sem noticiário
  assert.equal(r.t.series[1].sub, 'Série · Crime · Netflix');
  assert.equal(r.t.series[0].largo, poster);
  assert.equal(r.t.filmes.length, 1);
  assert.match(r.t.filmes[0].cartaz, /600x900bb\.jpg$/);

  // De novo, dentro de 6 horas: nenhum pedido.
  assert.equal((await buscar(O, semChave, r.guardado)).pedidos.length, 0);
  // Sem internet e sem nada guardado: avisa, não trava.
  assert.deepEqual((await buscar(O, () => null)).t, {filmes: [], series: []});

  const chave = 'a'.repeat(32);
  r = await buscar({...O, chave}, (url) => /themoviedb/.test(url) ? {results: [
    {id: /tv/.test(url.split('?')[0]) ? 1 : 2, title: 'Título', overview: 'Resumo', popularity: 5, backdrop_path: '/a.jpg', poster_path: '/b.jpg', release_date: '2026-01-01'},
    {id: 3, title: 'Sem imagem', backdrop_path: null, poster_path: '/b.jpg'}]} : null);
  assert.equal(r.pedidos.length, 4);   // Netflix e Apple TV, filmes e séries
  assert.ok(r.pedidos.every((u) => /language=pt-BR/.test(u) && /watch_region=BR/.test(u)));
  assert.deepEqual([r.t.filmes.length, r.t.series.length, r.t.filmes[0].servico, r.t.filmes[0].sub], [1, 1, 'netflix', 'Filme · 2026 · Netflix']);
  // Chave recusada: volta para as fontes sem chave.
  r = await buscar({...O, chave}, (url) => /themoviedb/.test(url) ? null : semChave(url));
  assert.equal(r.t.series.length, 2);
  console.log('filmes e séries: tudo certo');
})().catch((e) => { console.error(e); process.exit(1); });
