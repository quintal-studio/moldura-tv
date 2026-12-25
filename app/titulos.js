/*
 * Os filmes e as séries da página inicial. ES5.
 *
 * Com uma chave do TMDB (gratuita, posta no Estúdio): o que está em alta em cada streaming instalado, no país da pessoa.
 * Sem chave: séries com episódio novo na semana (TVmaze, CC BY-SA 4.0; a ideia e a escolha da imagem vêm do Free My TV)
 * e os filmes mais populares da loja da Apple no país.
 * Cada título: {id, tipo, titulo, sub, sinopse, largo, cartaz, servico}. servico é uma chave de SERVICOS.
 */
var Titulos = (function () {
  'use strict';
  var CACHE = 'moldura.titulos.1', VALIDADE = 6 * 3600000;
  // chave: [nome, como achar o app na TV, número no TMDB, nomes no TVmaze]
  var SERVICOS = {
    netflix: ['Netflix', /^netflix/i, '8', ['netflix']],
    prime: ['Prime Video', /prime video/i, '119|9', ['prime video', 'amazon prime video']],
    disney: ['Disney+', /disney/i, '337', ['disney+']],
    hbomax: ['HBO Max', /^(hbo ?)?max$/i, '1899', ['hbo max', 'max']],
    globoplay: ['Globoplay', /globoplay/i, '307', ['globoplay']],
    appletv: ['Apple TV', /apple tv/i, '350', ['apple tv', 'apple tv+']],
    paramount: ['Paramount+', /paramount/i, '531', ['paramount+']],
    crunchyroll: ['Crunchyroll', /crunchyroll/i, '283', ['crunchyroll']]
  };
  var FORA = ['News', 'Talk Show', 'Sports', 'Variety', 'Game Show', 'Award Show', 'Panel Show'];
  var GENEROS = {Drama: 'Drama', Comedy: 'Comédia', Action: 'Ação', Adventure: 'Aventura', Crime: 'Crime', Horror: 'Terror', Thriller: 'Suspense',
    Mystery: 'Mistério', Romance: 'Romance', Fantasy: 'Fantasia', 'Science-Fiction': 'Ficção científica', Family: 'Família', Anime: 'Anime',
    History: 'História', War: 'Guerra', Western: 'Faroeste', Music: 'Música', Supernatural: 'Sobrenatural', Medical: 'Médico', Legal: 'Tribunal', Espionage: 'Espionagem'};

  function pegar(url, pronto) {
    var x = new XMLHttpRequest(), fim = false;
    function acabar(d) { if (!fim) { fim = true; pronto(d); } }
    x.open('GET', url, true);
    x.timeout = 15000;
    x.onload = function () { var d = null; if (x.status === 200) { try { d = JSON.parse(x.responseText); } catch (e) {} } acabar(d); };
    x.onerror = x.ontimeout = function () { acabar(null); };
    x.send();
  }
  /** Um pedido por vez, com respiro: o TVmaze aceita 20 a cada 10 segundos, e a rede da TV é a mesma do vídeo. */
  function emFila(lista, respiro, fazer, fim) {
    var i = 0;
    (function proximo() {
      if (i >= lista.length) { fim(); return; }
      fazer(lista[i++], function () { setTimeout(proximo, respiro); });
    })();
  }
  function de(url, casa) { return typeof url === 'string' && casa.test(url) ? url : ''; }
  function texto(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function dia(atras) {
    var d = new Date(new Date().getTime() - atras * 86400000), m = d.getMonth() + 1, n = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (n < 10 ? '0' : '') + n;
  }

  function appDe(servico, apps) {
    var s = SERVICOS[servico];
    for (var i = 0; s && i < apps.length; i++) if (s[1].test(apps[i].nome)) return apps[i];
    return null;
  }

  // ---- Sem chave

  function filmesDaApple(o, pronto) {
    pegar('https://itunes.apple.com/' + o.pais.toLowerCase() + '/rss/topmovies/limit=30/json', function (d) {
      var l = d && d.feed && d.feed.entry || [], saida = [];
      l.forEach(function (e) {
        try {
          var fotos = e['im:image'], cartaz = de(fotos[fotos.length - 1].label, /^https:\/\/[a-z0-9-]+\.mzstatic\.com\/[^\s"']+$/).replace(/\/\d+x\d+bb\.\w+$/, '/600x900bb.jpg');
          if (!cartaz) return;
          saida.push({id: 'apple' + e.id.attributes['im:id'], tipo: 'filme', titulo: texto(e['im:name'].label), cartaz: cartaz, largo: '',
            sub: [o.filme, e.category.attributes.label, String(e['im:releaseDate'].label).slice(0, 4)].join(' · '),
            sinopse: texto(e.summary && e.summary.label), servico: 'appletv', loja: true});
        } catch (x) {}
      });
      pronto(saida);
    });
  }

  /** A imagem larga: de 1280 a 1920 é a melhor; muito maior pesa na memória da TV. */
  function fundoDoMaze(l) {
    var melhor = '', nota = 0;
    (l || []).forEach(function (i) {
      var r = i && i.resolutions && i.resolutions.original, w = r ? r.width : 0;
      if (!r || i.type !== 'background' || w < 1000 || w > 3840 || !(w > r.height * 1.4)) return;
      var n = w < 1280 ? 10000 + w : w <= 1920 ? 30000 + w : 20000 - w;
      if (n > nota && de(r.url, /^https:\/\/static\.tvmaze\.com\/[\w\/.\-]+$/)) { nota = n; melhor = r.url; }
    });
    return melhor;
  }

  function seriesDoMaze(o, apps, pronto) {
    var vistas = {}, lista = [], pedidos = [];
    for (var d = 0; d < 7; d++) pedidos.push(dia(d) + '&country=', dia(d) + '&country=' + o.pais);
    emFila(pedidos, 250, function (p, segue) {
      pegar('https://api.tvmaze.com/schedule/web?date=' + p, function (eps) {
        (eps || []).forEach(function (e) {
          var s = e && e._embedded && e._embedded.show, canal = s && s.webChannel && String(s.webChannel.name).toLowerCase(), servico = '';
          if (!s || !canal || vistas[s.id] || FORA.indexOf(s.type) >= 0) return;
          for (var k in SERVICOS) if (SERVICOS[k][3].indexOf(canal) >= 0) servico = k;
          if (!servico || !appDe(servico, apps)) return;
          vistas[s.id] = true;
          lista.push({s: s, servico: servico});
        });
        segue();
      });
    }, function () {
      var saida = [];
      lista.sort(function (a, b) { return (b.s.weight || 0) - (a.s.weight || 0); });
      emFila(lista.slice(0, 24), 400, function (x, segue) {
        pegar('https://api.tvmaze.com/shows/' + Number(x.s.id) + '/images', function (l) {
          var largo = fundoDoMaze(l), g = (x.s.genres || [])[0];
          if (largo && x.s.image) {
            saida.push({id: 'maze' + x.s.id, tipo: 'serie', titulo: texto(x.s.name), largo: largo, sinopse: '',
              cartaz: de(x.s.image.original, /^https:\/\/static\.tvmaze\.com\/[\w\/.\-]+$/),
              sub: [o.serie, g && (o.idioma === 'pt' ? GENEROS[g] || '' : g), SERVICOS[x.servico][0]].filter(Boolean).join(' · '), servico: x.servico});
          }
          segue();
        });
      }, function () { pronto(saida); });
    });
  }

  // ---- Com a chave do TMDB

  function doTmdb(o, apps, pronto) {
    var pedidos = [], saida = {filme: [], serie: []}, vistos = {};
    for (var k in SERVICOS) if (appDe(k, apps)) pedidos.push([k, 'movie', 'filme'], [k, 'tv', 'serie']);
    emFila(pedidos, 60, function (p, segue) {
      pegar('https://api.themoviedb.org/3/discover/' + p[1] + '?api_key=' + encodeURIComponent(o.chave) + '&language=' + (o.idioma === 'pt' ? 'pt-BR' : 'en-US') +
        '&watch_region=' + o.pais + '&with_watch_providers=' + encodeURIComponent(SERVICOS[p[0]][2]) +
        '&with_watch_monetization_types=flatrate&include_adult=false&sort_by=popularity.desc', function (d) {
        (d && d.results || []).slice(0, 12).forEach(function (r) {
          var id = 'tmdb' + p[1] + r.id, caminho = /^\/[\w.\-]+$/;
          if (vistos[id] || !de(r.backdrop_path, caminho) || !de(r.poster_path, caminho)) return;
          vistos[id] = true;
          saida[p[2]].push({id: id, tipo: p[2], titulo: texto(r.title || r.name), sinopse: texto(r.overview), nota: r.popularity || 0,
            largo: 'https://image.tmdb.org/t/p/w1280' + r.backdrop_path, cartaz: 'https://image.tmdb.org/t/p/w500' + r.poster_path,
            sub: [o[p[2]], String(r.release_date || r.first_air_date || '').slice(0, 4), SERVICOS[p[0]][0]].filter(Boolean).join(' · '), servico: p[0]});
        });
        segue();
      });
    }, function () {
      function ordenar(l) { return l.sort(function (a, b) { return b.nota - a.nota; }).slice(0, 30); }
      pronto(ordenar(saida.filme), ordenar(saida.serie));
    });
  }

  // ----

  var guardado = null, ocupado = false;
  function lerCache(marca) {
    if (!guardado) { try { guardado = JSON.parse(localStorage.getItem(CACHE)); } catch (e) {} }
    return guardado && guardado.marca === marca ? guardado : null;
  }

  /**
   * o: {idioma, pais, chave, filme, serie}. mudou({filmes, series}, terminou) é chamada já com o que está guardado, e de
   * novo quando chega algo novo. Sem internet, o que estava guardado continua valendo.
   */
  function carregar(o, apps, mudou) {
    var marca = [o.idioma, o.pais, o.chave, Object.keys(SERVICOS).filter(function (k) { return appDe(k, apps); })].join('/');
    var c = lerCache(marca), idade = c ? new Date().getTime() - c.quando : Infinity;
    if (c) mudou(c, true);
    if (ocupado || (idade >= 0 && idade < VALIDADE)) return;
    ocupado = true;
    function acabar(filmes, series) {
      ocupado = false;
      if (!filmes.length && !series.length) { if (!c) mudou({filmes: [], series: []}, true); return; }
      guardado = {marca: marca, quando: new Date().getTime(), filmes: filmes.length ? filmes : c ? c.filmes : [], series: series.length ? series : c ? c.series : []};
      if (!filmes.length || !series.length) guardado.quando -= VALIDADE - 600000;   // veio só metade: tenta de novo em 10 minutos
      try { localStorage.setItem(CACHE, JSON.stringify(guardado)); } catch (e) {}
      mudou(guardado, true);
    }
    function semChave() {
      filmesDaApple(o, function (filmes) {
        if (!c && filmes.length) mudou({filmes: filmes, series: []}, false);
        seriesDoMaze(o, apps, function (series) { acabar(filmes, series); });
      });
    }
    if (o.chave) doTmdb(o, apps, function (f, s) { if (f.length || s.length) acabar(f, s); else semChave(); }); else semChave();
  }

  return {carregar: carregar, appDe: appDe, SERVICOS: SERVICOS};
})();
