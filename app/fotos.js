/* As fotos do dono da TV: chegam do Estúdio, pela rede de casa, e ficam guardadas na TV (IndexedDB). ES5. */
var Fotos = (function () {
  'use strict';
  var PORTA = 8766, banco = null;

  function abrir(pronto) {
    if (banco) { pronto(banco); return; }
    try {
      var r = indexedDB.open('moldura', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('fotos', {keyPath: 'id'}); };
      r.onsuccess = function () { banco = r.result; pronto(banco); };
      r.onerror = function () { pronto(null); };
    } catch (e) { pronto(null); }
  }

  /** pronto([{id, tv, media}]), com endereços blob: prontos para <img>. */
  function listar(pronto) {
    abrir(function (b) {
      if (!b) { pronto([]); return; }
      var saida = [], r = b.transaction('fotos').objectStore('fotos').openCursor();
      r.onsuccess = function () {
        var c = r.result;
        if (!c) {
          saida.sort(function (x, y) { return y.quando - x.quando; });
          pronto(saida);
          return;
        }
        saida.push({id: c.value.id, quando: c.value.quando, tv: URL.createObjectURL(c.value.tv), media: URL.createObjectURL(c.value.media)});
        c['continue']();
      };
      r.onerror = function () { pronto([]); };
    });
  }

  function mexer(fazer, pronto) {
    abrir(function (b) {
      if (!b) { pronto(false); return; }
      var t = b.transaction('fotos', 'readwrite');
      t.oncomplete = function () { pronto(true); };
      t.onerror = t.onabort = function () { pronto(false); };   // onabort: sem espaço na TV
      fazer(t.objectStore('fotos'));
    });
  }
  function apagar(id, pronto) { mexer(function (o) { o['delete'](id); }, pronto); }

  function pedir(url, tipo, espera, pronto) {
    var x = new XMLHttpRequest(), fim = false;
    function acabar(codigo, r) { if (!fim) { fim = true; pronto(codigo, r); } }
    x.open('GET', url, true);
    x.responseType = tipo;
    x.timeout = espera;
    x.onload = function () { acabar(x.status, x.response); };
    x.onerror = x.ontimeout = function () { acabar(0, null); };
    x.send();
    return x;
  }

  /** Procura o Estúdio na rede de casa: a mesma faixa de endereços da TV, 24 de cada vez. pronto('192.168.0.10') ou ''. */
  function acharComputador(pronto) {
    TV.meuIp(function (ip) {
      if (!TV.real) { pronto(location.hostname || '127.0.0.1'); return; }
      if (!ip) { pronto(''); return; }
      var base = ip.replace(/\d+$/, ''), n = 0, abertos = 0, fim = false;
      function mais() {
        while (!fim && abertos < 24 && n < 254) {
          n++;
          if (base + n !== ip) tentar(base + n);
        }
        if (!fim && !abertos) { fim = true; pronto(''); }
      }
      function tentar(alvo) {
        abertos++;
        pedir('http://' + alvo + ':' + PORTA + '/ola', 'text', 1500, function (codigo, r) {
          abertos--;
          if (!fim && codigo === 200 && /^moldura/.test(r)) { fim = true; pronto(alvo); return; }
          if (!fim) mais();
        });
      }
      mais();
    });
  }

  /**
   * Busca todas as fotos com o código que aparece no Estúdio.
   * passo(feitas, total); fim('ok' | 'computador' | 'codigo' | 'espaco' | 'rede', quantas, chave do TMDB).
   */
  function receber(endereco, codigo, passo, fim) {
    function comecar(ip) {
      if (!ip) { fim('computador', 0); return; }
      var raiz = 'http://' + ip + ':' + PORTA + '/' + codigo + '/';
      pedir(raiz + 'lista', 'text', 8000, function (s, r) {
        var ids = null;
        if (s === 403) { fim('codigo', 0); return; }
        try { ids = JSON.parse(r); } catch (e) {}
        if (s !== 200 || !ids) { fim('computador', 0); return; }
        pedir(raiz + 'chave', 'text', 8000, function (k, chave) { buscar(ids, k === 200 && /^[0-9a-f]{32}$/.test(chave) ? chave : ''); });
      });
      function buscar(ids, chave) {
        var i = 0;
        function proxima() {
          if (i >= ids.length) { fim('ok', ids.length, chave); return; }
          passo(i, ids.length);
          var id = ids[i];
          pedir(raiz + 'tv/' + id, 'blob', 60000, function (a, tv) {
            if (a !== 200) { fim('rede', i, chave); return; }
            pedir(raiz + 'media/' + id, 'blob', 60000, function (b, media) {
              if (b !== 200) { fim('rede', i, chave); return; }
              mexer(function (o) { o.put({id: id, quando: new Date().getTime() - i, tv: tv, media: media}); }, function (ok) {
                if (!ok) { fim('espaco', i, chave); return; }
                i++;
                proxima();
              });
            });
          });
        }
        proxima();
      }
    }
    if (endereco) comecar(endereco); else acharComputador(comecar);
  }

  return {listar: listar, apagar: apagar, receber: receber};
})();
