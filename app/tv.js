/*
 * O lado da TV: apps, jogos, entradas HDMI e o Modo Arte, pelas APIs públicas do Tizen.
 * Num navegador comum há dados de exemplo, para ver e testar a tela no computador.
 *
 * O que se sabe sobre cada modelo (o visor org.tizen.tv-viewer, as fontes desconectadas, o nome do Gaming Hub)
 * vem do trabalho do Free My TV (MIT, github.com/simbasjungles/free-my-tv).
 */
var TV = (function () {
  'use strict';

  var tizen = window.tizen;
  var real = !!(tizen && tizen.application);
  var GAMING_HUB = 'com.samsung.tv.gaminghub', VISOR = 'org.tizen.tv-viewer';

  // Peças internas do sistema que getAppsInfo lista, mas que ninguém abre.
  var OCULTOS = new RegExp('^org\\.volt\\.|^org\\.tizen\\.(?!browser$|netflix-app$|primevideo$|globoplayapp$)|^ise-|^ug-|^lib-|^ep-|^test-|^adplatform\\.' +
    '|[Ss]ervice$|[Dd]aemon|Preview$|[Hh]elper$|AdPlayer|[Kk]eyboard' +
    '|^com\\.samsung\\.tv\\.(?!store$|SmartThingsApp$|aria-video$|tvplus$|gaminghub$)|^com\\.samsung\\.(tizen|ep|rdm)[.-]');
  var NOMES = {'NvZ26VG9Yw.HBOGOLAG': 'HBO Max', 'evKhCgZelL.AmazonIgnitionLauncher2': 'Prime Video', 'org.tizen.globoplayapp': 'Globoplay'};

  function euMesmo() { try { return tizen.application.getCurrentApplication().appInfo.id; } catch (e) { return ''; } }

  function apps(pronto) {
    if (!real) {
      pronto(['Netflix', 'YouTube', 'Globoplay', 'Prime Video', 'Disney+', 'HBO Max', 'Apple TV', 'Spotify', 'Samsung TV Plus', 'Internet', 'SmartThings', 'Plex', 'Twitch', 'Crunchyroll', 'Paramount+', 'Deezer', 'Galeria'].map(function (n) {
        return {id: 'exemplo.' + n, nome: n, icone: ''};
      }).concat([{id: GAMING_HUB, nome: 'Gaming Hub', icone: ''}]));
      return;
    }
    var eu = euMesmo();
    try {
      tizen.application.getAppsInfo(function (l) {
        var saida = [];
        for (var i = 0; i < l.length; i++) {
          var a = l[i];
          if (!a.id || a.id === eu || a.show === false || OCULTOS.test(a.id)) continue;
          var ic = a.iconPath || '';
          if (ic && ic.indexOf('://') < 0) ic = 'file://' + ic;
          saida.push({id: a.id, nome: NOMES[a.id] || a.name || a.id, icone: ic});
        }
        pronto(saida);
      }, function () { pronto([]); });
    } catch (e) { pronto([]); }
  }

  function abrir(id, pronto) {
    if (!real) { pronto(true); return; }
    try {
      tizen.application.launch(id, function () { pronto(true); }, function () { pronto(false); });
    } catch (e) { pronto(false); }
  }

  function fontes(pronto) {
    try {
      tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (v) {
        pronto(v.connected || [], v.disconnected || []);
      }, function () { pronto([], []); });
    } catch (e) { pronto([], []); }
  }

  /** As HDMI, com o nome que a TV deu ao aparelho ("PlayStation 5"). Um console em repouso conta como desconectado. */
  function entradas(pronto) {
    if (!real) {
      pronto([{numero: 1, nome: 'PlayStation 5', ligada: true}, {numero: 2, nome: 'Xbox Series X', ligada: true}, {numero: 3, nome: 'Nintendo Switch', ligada: false}]);
      return;
    }
    fontes(function (com, sem) {
      var saida = [];
      function juntar(l, ligada) {
        for (var i = 0; i < l.length; i++) {
          if (l[i].type !== 'HDMI') continue;
          saida.push({numero: l[i].number, nome: l[i].editName || 'HDMI ' + l[i].number, ligada: ligada});
        }
      }
      juntar(com, true);
      juntar(sem, false);
      saida.sort(function (a, b) { return a.numero - b.numero; });
      pronto(saida);
    });
  }

  /**
   * Troca a fonte e chama o visor da própria Samsung. O vídeo nunca passa pelo Moldura: Modo Jogo, ALLM, VRR e a
   * Barra de Jogos continuam sendo os da TV.
   */
  function abrirEntrada(numero, pronto) {
    if (!real) { pronto(true); return; }
    fontes(function (com, sem) {
      var todas = com.concat(sem), alvo = null;
      for (var i = 0; i < todas.length; i++) if (todas[i].type === 'HDMI' && todas[i].number === numero) alvo = todas[i];
      if (!alvo) { pronto(false); return; }
      try {
        tizen.tvwindow.setSource(alvo, function () { abrir(VISOR, pronto); }, function () { pronto(false); });
      } catch (e) { pronto(false); }
    });
  }

  /**
   * Pede o Modo Arte ao serviço da própria TV. A Samsung não documenta isso para apps, e muitos modelos recusam:
   * pronto(false) é uma resposta normal, e quem chama mostra o caminho pelo controle.
   */
  function modoArte(pronto) {
    var fim = false, ws = null, espera = setTimeout(function () { acabar(false); }, 5000);
    var id = 'moldura-' + new Date().getTime();
    function acabar(ok) {
      if (fim) return;
      fim = true;
      clearTimeout(espera);
      try { ws.close(); } catch (e) {}
      pronto(ok);
    }
    if (!real) { acabar(false); return; }
    try { ws = new WebSocket('ws://127.0.0.1:8001/api/v2/channels/com.samsung.art-app?name=TW9sZHVyYQ=='); } catch (e) { acabar(false); return; }
    ws.onerror = ws.onclose = function () { acabar(false); };
    ws.onmessage = function (ev) {
      var m = null, d = null;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.event === 'ms.channel.unauthorized' || m.event === 'ms.channel.timeOut') { acabar(false); return; }
      if (m.event === 'ms.channel.ready') {
        ws.send(JSON.stringify({method: 'ms.channel.emit', params: {event: 'art_app_request', to: 'host',
          data: JSON.stringify({request: 'set_artmode_status', value: 'on', id: id, request_id: id})}}));
        return;
      }
      if (m.event !== 'd2d_service_message') return;
      try { d = typeof m.data === 'string' ? JSON.parse(m.data) : m.data; } catch (e) { return; }
      if (d.event === 'error' && (d.request_id || d.id) === id) acabar(false);
      if ((d.event === 'art_mode_changed' || d.event === 'artmode_status') && (d.status || d.value) === 'on') acabar(true);
    };
  }

  /** Enquanto a nossa tela de bloqueio aparece, a proteção de tela da TV espera. */
  function protecaoDeTela(ligada) {
    try {
      var a = window.webapis.appcommon;
      a.setScreenSaver(ligada ? a.AppCommonScreenSaverState.SCREEN_SAVER_ON : a.AppCommonScreenSaverState.SCREEN_SAVER_OFF);
    } catch (e) {}
  }

  /*
   * O botão Home abre sempre a tela da Samsung, e nenhum app pode tomá-lo. Enquanto está na frente algo aberto por aqui,
   * o Moldura observa duas coisas, uma vez por segundo, e volta para a frente quando uma delas muda:
   *  - o servidor da TV (porta 8001) deixa de dizer que aquele app está visível;
   *  - a janela da tela inicial da Samsung (JANELA_HOME) começa a rodar. Para HDMI é o único sinal.
   * O método é do Free My TV (watchBack), que o mediu em TVs de 2020 a 2024. Nada disso é documentado pela Samsung.
   * Home apertado dentro do próprio Moldura abre a tela da Samsung, como sempre.
   */
  var JANELA_HOME = 'com.samsung.tv.homeupdateview', vigia = null;
  var NUMEROS = {'org.tizen.netflix-app': '3201907018807', 'org.tizen.primevideo': '3201910019365', 'org.tizen.globoplayapp': '3202007021424',
    'MCmYXNxgcu.DisneyPlus': '3201901017640', 'rJeHak5zRg.Spotify': '3201606009684', 'OGLLvqej7u.CrunchyrollWebApp': '3202302030097',
    'com.samsung.tv.aria-video': '3201807016597'};

  function pararVigia() { if (vigia) clearInterval(vigia.relogio); vigia = null; }

  function voltarParaFrente() {
    var eu = euMesmo();
    function lancar() { try { tizen.application.launch(eu); } catch (e) {} }
    try {
      tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default', null, null, null, []), eu, null, lancar);
    } catch (e) { lancar(); }
  }

  /** pronto(true | false), null se o servidor não conhece o app, undefined se não respondeu. */
  function visivel(id, pronto) {
    var x = new XMLHttpRequest(), fim = false;
    function acabar(v) { if (!fim) { fim = true; pronto(v); } }
    x.open('GET', 'http://127.0.0.1:8001/api/v2/applications/' + encodeURIComponent(NUMEROS[id] || id), true);
    x.timeout = 1500;
    x.onload = function () {
      var r = null;
      try { r = JSON.parse(x.responseText); } catch (e) {}
      acabar(x.status === 200 && r && typeof r.visible === 'boolean' ? r.visible : null);
    };
    x.onerror = x.ontimeout = function () { acabar(undefined); };
    x.send();
  }

  function vigiar(id) {
    pararVigia();
    if (!real) return;
    var v = vigia = {saiu: false, esperas: 0, visto: false, sumiu: 0, perguntas: 0, conhece: true, ocupado: false, home: null, listando: false};
    function voltar() { if (vigia === v && document.hidden) { pararVigia(); voltarParaFrente(); } }
    function perguntar() {
      if (vigia !== v || v.ocupado || !v.conhece) return;
      if (!v.visto && ++v.perguntas > 50) { v.conhece = false; return; }
      v.ocupado = true;
      visivel(id, function (r) {
        v.ocupado = false;
        if (vigia !== v) return;
        if (r === null) v.conhece = false;
        else if (r === true) { v.visto = true; v.sumiu = 0; }
        else if (r === false && v.visto && document.hidden) { if (++v.sumiu >= 2) voltar(); else perguntar(); }   // confirma na hora
      });
    }
    v.relogio = setInterval(function () {
      if (!document.hidden) { if (v.saiu || ++v.esperas > 50) pararVigia(); return; }
      v.saiu = true;
      if (!v.listando) {
        v.listando = true;
        try {
          tizen.application.getAppsContext(function (l) {
            var aberta = false;
            v.listando = false;
            for (var i = 0; i < l.length; i++) if (l[i].appId === JANELA_HOME) aberta = true;
            if (aberta && v.home === false) voltar();
            v.home = aberta;
          }, function () { v.listando = false; });
        } catch (e) {}
      }
      perguntar();
    }, 400);
  }

  /** O endereço da TV na rede de casa, para achar o Estúdio: pronto('192.168.0.20') ou pronto(''). */
  function meuIp(pronto) {
    var tipos = ['ETHERNET_NETWORK', 'WIFI_NETWORK'];
    function tentar() {
      if (!tipos.length) { pronto(''); return; }
      try {
        tizen.systeminfo.getPropertyValue(tipos.shift(), function (r) {
          if (/^\d+\.\d+\.\d+\.\d+$/.test(r.ipAddress || '') && r.ipAddress !== '0.0.0.0') pronto(r.ipAddress); else tentar();
        }, tentar);
      } catch (e) { pronto(''); }
    }
    tentar();
  }

  function sair() { try { tizen.application.getCurrentApplication().exit(); } catch (e) {} }

  return {real: real, GAMING_HUB: GAMING_HUB, apps: apps, abrir: abrir, entradas: entradas, abrirEntrada: abrirEntrada,
    modoArte: modoArte, vigiar: vigiar, VISOR: VISOR, meuIp: meuIp, protecaoDeTela: protecaoDeTela, sair: sair};
})();
