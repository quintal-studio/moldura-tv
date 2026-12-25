/* Moldura: a galeria, os apps, os jogos, as fotos, os ajustes e a tela de bloqueio. ES5, sem bibliotecas. */
(function () {
  'use strict';

  var CONFIG = window.CONFIG || {}, CHAVE = 'moldura.v1';
  var TEXTOS = {
    pt: {fonteTmdb: 'Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Disponibilidade: JustWatch.', fonteLivre: 'Séries: TVmaze. Filmes: Apple.',
      galeria: 'Para você', destaques: 'Destaques', filmes: 'Filmes', series: 'Séries', obras: 'Obras de arte', filme: 'Filme', serie: 'Série',
      abrirApp: 'Abrir ', loja: 'Aluguel ou compra', carregando: 'Buscando filmes e séries…', semTitulos: 'Não consegui buscar os títulos. Confira a internet da TV.', fotos: 'Minhas fotos', jogos: 'Jogos', apps: 'Todos os apps',
      arte: 'Modo Arte', bloquear: 'Bloquear', ajustes: 'Ajustes', emUso: 'Tela de bloqueio',
      conectado: 'Conectado', repouso: 'Desligado ou em repouso', nuvem: 'Jogos na nuvem', falhou: 'A TV não conseguiu abrir ',
      arteFalhou: 'Esta TV não deixa apps ligarem o Modo Arte. Aperte rapidamente o botão liga/desliga do controle.',
      usar: 'Usar na tela de bloqueio', usando: 'Pronto: esta é a sua tela de bloqueio.', remover: 'Remover da TV', voltar: 'Voltar',
      adicionar: 'Adicionar fotos', doComputador: 'Do seu computador', minhaFoto: 'Minha foto',
      codigo: 'Código', computador: 'Computador', sozinho: 'Procurar sozinho', digitar: 'Digitar',
      passos: ['No computador, abra o Estúdio Moldura.', 'Em Minhas fotos, escolha as fotos e clique em Enviar para o app da TV.', 'Digite aqui o código que apareceu lá.'],
      procurando: 'Procurando o seu computador…', baixando: 'Recebendo foto ', de: ' de ', recebidas: 'Fotos recebidas: ', chaveOk: 'Pronto: filmes e séries completos.',
      e_computador: 'Não achei o Estúdio. Confira se ele está aberto e na mesma rede, ou digite o endereço que aparece nele.',
      e_codigo: 'Código errado ou vencido. Gere outro no Estúdio.', e_espaco: 'A TV não tem mais espaço para fotos.', e_rede: 'A conexão caiu no meio. Tente de novo.',
      posicao: 'Posição do relógio', relogio: 'Relógio', data: 'Data', clima: 'Clima', cidade: 'Cidade', frase: 'Frase', legenda: 'Nome da obra',
      aparencia: 'Aparência', clara: 'Clara', escura: 'Escura', home: 'Botão Home volta para o Moldura',
      espera: 'Bloquear sem uso após', depois: '10 minutos após bloquear', idioma: 'Idioma', sim: 'Sim', nao: 'Não', nunca: 'Nunca', min: ' min',
      topo: 'No alto', esquerda: 'Esquerda', centro: 'Centro', baixo: 'Embaixo',
      paraArte: 'Ir para o Modo Arte', ficar: 'Continuar na tela', vazio: 'Escrever', buscando: 'Procurando a cidade…',
      semCidade: 'Cidade não encontrada. Confira o nome e a internet da TV.',
      dica: 'Setas para os lados mudam o valor. O sensor de movimento pertence ao Modo Arte: ajuste-o no Estúdio, no computador, ou nas configurações do Modo Arte.'},
    en: {fonteTmdb: 'This product uses the TMDB API but is not endorsed or certified by TMDB. Availability: JustWatch.', fonteLivre: 'Shows: TVmaze. Movies: Apple.',
      galeria: 'For you', destaques: 'Featured', filmes: 'Movies', series: 'Shows', obras: 'Artworks', filme: 'Movie', serie: 'Series',
      abrirApp: 'Open ', loja: 'Rent or buy', carregando: 'Looking for movies and shows…', semTitulos: 'Could not fetch titles. Check the TV\'s internet connection.', fotos: 'My photos', jogos: 'Games', apps: 'All apps',
      arte: 'Art Mode', bloquear: 'Lock', ajustes: 'Settings', emUso: 'Lock screen',
      conectado: 'Connected', repouso: 'Off or in standby', nuvem: 'Cloud gaming', falhou: 'The TV could not open ',
      arteFalhou: 'This TV does not let apps turn Art Mode on. Briefly press the power button on the remote.',
      usar: 'Use as lock screen', usando: 'Done: this is your lock screen.', remover: 'Remove from TV', voltar: 'Back',
      adicionar: 'Add photos', doComputador: 'From your computer', minhaFoto: 'My photo',
      codigo: 'Code', computador: 'Computer', sozinho: 'Find automatically', digitar: 'Type',
      passos: ['On your computer, open the Moldura Studio.', 'Under My photos, pick the photos and click Send to the TV app.', 'Type the code shown there.'],
      procurando: 'Looking for your computer…', baixando: 'Receiving photo ', de: ' of ', recebidas: 'Photos received: ', chaveOk: 'Done: full movies and shows.',
      e_computador: 'Studio not found. Check that it is open and on the same network, or type the address it shows.',
      e_codigo: 'Wrong or expired code. Get a new one in the Studio.', e_espaco: 'The TV has no room for more photos.', e_rede: 'The connection dropped. Try again.',
      posicao: 'Clock position', relogio: 'Clock', data: 'Date', clima: 'Weather', cidade: 'City', frase: 'Message', legenda: 'Artwork name',
      aparencia: 'Appearance', clara: 'Light', escura: 'Dark', home: 'Home button returns to Moldura',
      espera: 'Lock when idle for', depois: '10 minutes after locking', idioma: 'Language', sim: 'Yes', nao: 'No', nunca: 'Never', min: ' min',
      topo: 'Top', esquerda: 'Left', centro: 'Centre', baixo: 'Bottom',
      paraArte: 'Go to Art Mode', ficar: 'Stay on screen', vazio: 'Write', buscando: 'Looking for the city…',
      semCidade: 'City not found. Check the name and the TV\'s internet connection.',
      dica: 'Left and right change a value. The motion sensor belongs to Art Mode: set it in the Studio on your computer, or in the Art Mode settings.'}
  };

  var P = {fundo: 'obra:noiteestrelada', posicao: 'topo', relogio: true, data: true, clima: true, cidade: null, frase: '', legenda: true,
    aparencia: 'clara', home: true, espera: 5, depois: 'arte', idioma: /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en', computador: '', tmdb: '', pais: '', usos: {}};
  (function () {
    function juntar(o) { for (var k in o) if (Object.prototype.hasOwnProperty.call(P, k)) P[k] = o[k]; }
    juntar(CONFIG.preferencias || {});
    try { juntar(JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) {}
    if (!TEXTOS[P.idioma]) P.idioma = 'pt';
    if (!/^[A-Z]{2}$/.test(P.pais)) P.pais = (/-([A-Z]{2})$/.exec(navigator.language || '') || [])[1] || (P.idioma === 'pt' ? 'BR' : 'US');
  })();
  function gravar() { try { localStorage.setItem(CHAVE, JSON.stringify(P)); } catch (e) {} }
  function T(k) { return TEXTOS[P.idioma][k]; }
  function $(id) { return document.getElementById(id); }
  function el(classe, texto, tag) { var e = document.createElement(tag || 'div'); e.className = classe; if (texto) e.textContent = texto; return e; }
  function mover(e, t) { e.style.webkitTransform = t; e.style.transform = t; }

  // ---- As imagens: obras de museu, fotos que vieram no pacote e fotos recebidas do computador

  var recebidas = [];
  function obras() {
    return OBRAS.map(function (o) {
      return {id: 'obra:' + o.id, titulo: o.titulo[P.idioma], sub: o.autor + ' · ' + o.ano, tv: 'arte/' + o.id + '.jpg', media: 'arte/media/' + o.id + '.jpg', obra: true, alto: o.alto};
    });
  }
  function fotos() {
    return recebidas.map(function (f) { return {id: 'minha:' + f.id, tv: f.tv, media: f.media, chave: f.id}; })
      .concat((CONFIG.fotos || []).map(function (f) { return {id: 'foto:' + f.tv, tv: f.tv, media: f.media}; }))
      .map(function (f, i) { f.titulo = T('minhaFoto') + ' ' + (i + 1); f.sub = ''; return f; });
  }
  function achar(id) {
    var l = fotos().concat(obras());
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return obras()[0];   // a foto foi removida: volta a primeira obra
  }

  var clima = '', pronta = {url: '', img: null};
  /** A imagem da tela de bloqueio, inteira. Só a última fica na memória. */
  function desenharBloqueio() {
    var item = achar(P.fundo);
    function pintar(img) {
      var c = $('bloqueio').getContext('2d'), agora = new Date(), m = agora.getMinutes();
      Cenas.pintarFundo(c, 1920, 1080, img);
      Cenas.pintarTexto(c, 1920, 1080, {posicao: P.posicao, agora: P.relogio ? agora : null, mostrarData: P.data, clima: P.clima ? clima : '',
        frase: P.frase, idioma: P.idioma, imagem: img, legenda: P.legenda && item.obra ? [item.titulo, item.sub] : null,
        dx: (m % 7 - 3) * 6, dy: (m % 5 - 2) * 6});   // anda alguns pixels por minuto, contra marcas na tela
    }
    if (pronta.url === item.tv) { pintar(pronta.img); return; }
    var i = new Image();
    i.onload = function () { if (achar(P.fundo).tv === item.tv) { pronta = {url: item.tv, img: i}; pintar(i); } };
    i.onerror = function () { pintar(null); };
    i.src = item.tv;
  }

  // ---- Clima (Open-Meteo, sem chave)

  function pegar(url, pronto) {
    var x = new XMLHttpRequest();
    x.open('GET', url, true);
    x.timeout = 12000;
    x.onload = function () { var d = null; try { d = JSON.parse(x.responseText); } catch (e) {} pronto(d); };
    x.onerror = x.ontimeout = function () { pronto(null); };
    x.send();
  }

  function atualizarClima() {
    if (!P.clima || !P.cidade) { clima = ''; relogio(); return; }
    var cidade = P.cidade;
    pegar('https://api.open-meteo.com/v1/forecast?latitude=' + cidade.lat + '&longitude=' + cidade.lon + '&current=temperature_2m', function (d) {
      if (cidade !== P.cidade || !d || !d.current) return;
      clima = Math.round(d.current.temperature_2m) + '° ' + cidade.nome;
      relogio();
    });
  }

  function procurarCidade(nome) {
    if (!nome) { P.cidade = null; gravar(); atualizarClima(); montarAjustes(); return; }
    avisar(T('buscando'));
    pegar('https://geocoding-api.open-meteo.com/v1/search?count=1&language=' + P.idioma + '&name=' + encodeURIComponent(nome), function (d) {
      var r = d && d.results && d.results[0];
      if (!r) { avisar(T('semCidade')); return; }
      P.cidade = {nome: r.name, lat: Math.round(r.latitude * 100) / 100, lon: Math.round(r.longitude * 100) / 100};
      P.clima = true;
      gravar();
      avisar(r.name + (r.admin1 ? ', ' + r.admin1 : ''));
      atualizarClima();
      if (folha === 'ajustes') montarAjustes();
    });
  }

  // ---- O fundo da tela inicial: a arte em foco, desfocada

  /**
   * Desfoque só com drawImage (ctx.filter não existe nas TVs antigas, e ler os pixels de uma foto local é proibido):
   * a imagem pequena é somada a cópias deslocadas dela, cada vez mais longe, na média.
   */
  function desfocar(tela) {
    var w = 128, h = 72, a = document.createElement('canvas'), b = document.createElement('canvas'), t;
    a.width = b.width = w;
    a.height = b.height = h;
    a.getContext('2d').drawImage(tela, 0, 0, w, h);
    [1, 2, 3, 5, 3, 2, 1].forEach(function (d) {
      var c = b.getContext('2d');
      c.globalAlpha = 1;
      c.drawImage(a, 0, 0);
      [[-d, 0], [d, 0], [0, -d], [0, d], [-d, -d], [d, d], [-d, d], [d, -d]].forEach(function (o, i) {
        c.globalAlpha = 1 / (i + 2);
        c.drawImage(a, 0, 0);
        c.drawImage(a, o[0], o[1]);
      });
      t = a; a = b; b = t;
    });
    return a;
  }

  var ambiente = '', camada = 0, tempoAmbiente = null;
  function pintarAmbiente(url) {
    clearTimeout(tempoAmbiente);
    if (!url || url === ambiente) return;
    tempoAmbiente = setTimeout(function () {
      var i = new Image();
      i.onload = function () {
        var telas = document.querySelectorAll('.fundo'), nova = telas[camada = 1 - camada], borrada = desfocar(i), v = $('doca').querySelector('.vidro');
        nova.getContext('2d').drawImage(borrada, 0, 0);
        nova.className = 'fundo visivel';
        telas[1 - camada].className = 'fundo';
        v.getContext('2d').drawImage(borrada, 40 / 15, 836 / 15, 1840 / 15, 206 / 15, 0, 0, v.width, v.height);
        ambiente = url;
      };
      i.src = url;
    }, ambiente ? 450 : 0);
  }

  // ---- Início

  function relogio() {
    $('r-hora').textContent = Cenas.hora(new Date());
    $('r-clima').textContent = P.clima ? clima : '';
    if (bloqueada) desenharBloqueio();
  }

  // Logos oficiais (procedência em LICENCAS-DE-TERCEIROS.md): [nome, cor de cima, cor de baixo, arquivo, largura, altura, em branco].
  var MARCAS = [
    [/^netflix/i, '#1C1C1E', '#000000', 'netflix', 142, 40], [/^youtube/i, '#FFFFFF', '#F1F1F3', 'youtube', 142, 32],
    [/globoplay/i, '#FF7A1A', '#FF2D55', 'globoplay', 146, 34, 1], [/prime video/i, '#2FA8FF', '#0A6BE0', 'prime', 146, 48, 1],
    [/disney/i, '#17337F', '#0A1747', 'disney', 142, 80, 1], [/^(hbo ?)?max$/i, '#5A2BD9', '#2A0F8F', 'hbomax', 98, 72, 1],
    [/apple tv/i, '#1C1C1E', '#000000', 'appletv', 116, 60, 1], [/spotify/i, '#1F1F1F', '#0C0C0C', 'spotify', 140, 44],
    [/twitch/i, '#FFFFFF', '#F1EDFB', 'twitch', 138, 48], [/^plex/i, '#FFFFFF', '#F1F1F3', 'plex', 112, 52],
    [/crunchyroll/i, '#FF7F1F', '#F05A00', 'crunchyroll', 156, 30, 1], [/deezer/i, '#FFFFFF', '#F4EEFF', 'deezer', 142, 40],
    [/paramount/i, '#0A6BFF', '#0038C2', 'paramount', 146, 36, 1], [/smartthings/i, '#FFFFFF', '#EEF4FB', 'smartthings', 156, 34],
    [/samsung tv plus/i, '#FFFFFF', '#F1F1F3', 'tvplus', 84, 92], [/^internet$/i, '#4A7DFF', '#2B3FD0'], [/^galeria$/i, '#FF9F43', '#EE5253']
  ];
  var CONSOLES = [[/playstation|\bps[2-5]/i, '#1F6FEB, #0A3FA8', 'playstation'], [/xbox/i, '#1E9E3A, #0B6420', 'xbox'], [/switch|nintendo/i, '#F0353F, #C40D1D', 'switch']];

  function imagem(src, classe) { var i = document.createElement('img'); i.alt = ''; i.className = classe; i.src = src; return i; }

  function face(nome, icone) {
    var f = el('face'), m = null, img;
    for (var i = 0; i < MARCAS.length && !m; i++) if (MARCAS[i][0].test(nome)) m = MARCAS[i];
    f.style.background = m ? 'linear-gradient(to bottom, ' + m[1] + ', ' + m[2] + ')' : 'linear-gradient(to bottom, #6A6A72, #3A3A40)';
    if (m && m[3]) {
      img = imagem('logos/' + m[3] + '.svg', 'marca' + (m[6] ? ' branca' : ''));
      img.style.width = m[4] + 'px';
      img.style.height = m[5] + 'px';
    } else if (icone) {
      img = imagem(icone, '');
      img.onerror = function () { f.removeChild(img); f.appendChild(el('escrita', nome)); };
    } else img = el('escrita', nome);
    f.appendChild(img);
    return f;
  }

  function abrirOuAvisar(nome, vigiado) {
    return function (ok) {
      if (!ok) avisar(T('falhou') + nome + '.'); else if (P.home) TV.vigiar(vigiado);
    };
  }

  var ICONES = {
    arte: '<path d="M3 5h26v18H3z"/><path d="M7 19l6-7 5 5 3-3 4 5"/><path d="M12 28h8"/>',
    bloquear: '<rect x="6" y="14" width="20" height="14" rx="3"/><path d="M10 14v-4a6 6 0 0 1 12 0v4"/>',
    ajustes: '<path d="M4 9h12M22 9h6M4 23h6M16 23h12"/><circle cx="19" cy="9" r="3"/><circle cx="13" cy="23" r="3"/>'
  };

  function montarInicio() {
    document.documentElement.lang = P.idioma === 'pt' ? 'pt-BR' : 'en';
    $('titulo').textContent = T('galeria');
    $('todos').querySelector('h2').textContent = T('apps');
    var b = $('botoes'), a = $('abas');
    b.innerHTML = a.innerHTML = '';
    [['arte', irParaArte], ['bloquear', bloquear], ['ajustes', function () { abrirFolha('ajustes'); }]].forEach(function (x) {
      var e = el('botao foco');
      e.innerHTML = '<svg viewBox="0 0 32 32">' + ICONES[x[0]] + '</svg>';
      e.appendChild(el('nome', T(x[0])));
      e.chave = x[0];
      e.acao = x[1];
      b.appendChild(e);
    });
    ['destaques', 'filmes', 'series', 'obras', 'fotos', 'jogos'].forEach(function (x) {
      var e = el('aba foco' + (x === aba ? ' ativa' : ''), T(x));
      e.chave = 'aba-' + x;
      e.aba = x;
      e.acao = function () { trocarAba(x); };
      a.appendChild(e);
    });
    montarFila();
    relogio();
  }

  var aba = 'destaques', aberto = {destaques: 0, filmes: 0, series: 0, obras: 0, fotos: 0, jogos: 0}, entradas = [], hub = null;
  var appsDaTv = [], titulos = {filmes: [], series: []}, titulosProntos = false;

  function carregarTitulos() {
    Titulos.carregar({idioma: P.idioma, pais: P.pais, chave: P.tmdb, filme: T('filme'), serie: T('serie')}, appsDaTv, function (t, prontos) {
      var chave = foco && foco.chave;
      titulos = t;
      titulosProntos = prontos;
      if (folha || !/^(destaques|filmes|series)$/.test(aba)) return;
      montarFila();
      if (!foco) voltarFoco(chave, $('fila').querySelector('.foco'));   // o cartão em foco foi refeito
    });
  }

  /** Destaques: uma série, um filme, uma série… */
  function daAba() {
    if (aba !== 'destaques') return titulos[aba];
    var l = [];
    for (var i = 0; i < 12; i++) { if (titulos.series[i]) l.push(titulos.series[i]); if (titulos.filmes[i]) l.push(titulos.filmes[i]); }
    return l;
  }

  function cartaoDeTitulo(t) {
    var e = cartao(t.largo ? 'com-larga' : 'ficha', t.titulo, t.sub, function () { abrirObra(t); }), q = e.firstChild, app = Titulos.appDe(t.servico, appsDaTv);
    e.chave = t.id;
    e.item = {media: t.largo || t.cartaz, cartaz: t.cartaz, largo: t.largo};
    if (!t.largo) {
      var r = el('resumo');
      r.appendChild(el('', t.titulo, 'strong'));
      r.appendChild(el('', t.sinopse, 'span'));
      q.appendChild(r);
    }
    if (app) { var s = el('selo'); s.appendChild(face(app.nome, app.icone)); q.appendChild(s); }
    return e;
  }

  /** Põe as imagens de um cartão, na ordem de baixo para cima. */
  function porImagens(c) {
    var q = c.firstChild, antes = q.firstChild, i = c.item;
    function por(src, classe) { q.insertBefore(imagem(src, classe), antes); }
    if (!i.cartaz) { por(i.media, 'arte' + (i.alto ? ' alto' : '')); return; }
    por(i.media, i.largo ? 'arte' : 'eco');
    por(i.cartaz, 'cartaz');
  }

  function trocarAba(x) {
    if (x === aba) return;
    aba = x;
    [].forEach.call($('abas').children, function (e) {
      e.className = e.className.replace(' ativa', '') + (e.aba === x ? ' ativa' : '');
    });
    montarFila();
  }

  function cartao(classe, titulo, sub, acao) {
    var e = el('cartao foco ' + classe), q = el('quadro');
    e.appendChild(q);
    e.appendChild(el('', titulo, 'h3'));
    e.appendChild(el('', sub, 'p'));
    e.chave = 'cartao-' + titulo;
    e.acao = acao;
    return e;
  }

  function montarFila() {
    var t = $('fila').querySelector('.trilho');
    t.innerHTML = '';
    if (/^(destaques|filmes|series)$/.test(aba)) {
      daAba().forEach(function (x) { t.appendChild(cartaoDeTitulo(x)); });
      if (!t.firstChild) {
        var vazio = cartao('recado', '', '', carregarTitulos);
        vazio.firstChild.appendChild(el('espera', T(titulosProntos ? 'semTitulos' : 'carregando')));
        t.appendChild(vazio);
      }
    } else if (aba === 'jogos') {
      if (hub) {
        var g = cartao('largo', 'Gaming Hub', T('nuvem'), function () { TV.abrir(hub.id, abrirOuAvisar('Gaming Hub', hub.id)); });
        g.firstChild.style.background = 'linear-gradient(to bottom, #7B4DFF, #3A1FB8)';
        g.firstChild.appendChild(el('palavra', 'Gaming Hub'));
        t.appendChild(g);
      }
      entradas.forEach(function (h) {
        var c = null, e;
        CONSOLES.forEach(function (x) { if (x[0].test(h.nome)) c = x; });
        e = cartao('largo' + (h.ligada ? '' : ' apagado'), h.nome, 'HDMI ' + h.numero + ' · ' + T(h.ligada ? 'conectado' : 'repouso'), function () {
          TV.abrirEntrada(h.numero, abrirOuAvisar(h.nome, TV.VISOR));
        });
        e.firstChild.style.background = 'linear-gradient(to bottom, ' + (c ? c[1] : '#6A6A72, #3A3A40') + ')';
        e.firstChild.appendChild(c ? imagem('logos/' + c[2] + '.svg', 'logo branca') : el('palavra', 'HDMI ' + h.numero));
        t.appendChild(e);
      });
    } else {
      (aba === 'obras' ? obras() : fotos()).forEach(function (o) {
        var e = cartao('', o.titulo, o.sub, function () { abrirObra(o); });
        e.item = o;
        if (o.id === P.fundo) e.firstChild.appendChild(el('em-uso', T('emUso')));
        t.appendChild(e);
      });
      if (aba === 'fotos') {
        var m = cartao('', T('adicionar'), T('doComputador'), function () { abrirFolha('receber'); });
        m.firstChild.appendChild(el('mais', '+'));
        t.insertBefore(m, t.firstChild);
      }
    }
    if (foco && !document.body.contains(foco)) foco = null;
    abrirCartao(Math.min(aberto[aba], Math.max(0, t.children.length - 1)));
  }

  /** O cartão n cresce, o trilho o leva para a esquerda, e só as imagens por perto são carregadas. */
  function abrirCartao(n) {
    var t = $('fila').querySelector('.trilho'), l = t.children, passo = aba === 'jogos' ? 450 : 360;
    aberto[aba] = n;
    for (var i = 0; i < l.length; i++) {
      var c = l[i], aberta = i === n && !!c.item, img = c.querySelector('.quadro > img');
      c.className = c.className.replace(' aberto', '') + (aberta ? ' aberto' : '');
      if (!c.item) continue;
      if (Math.abs(i - n) <= 6) { if (!img) porImagens(c); }
      else if (img && Math.abs(i - n) > 9) [].forEach.call(c.querySelectorAll('.quadro > img'), function (x) { x.parentNode.removeChild(x); });
    }
    var total = l.length * passo - 40 + (l[n] && l[n].item ? 720 : 0);
    mover(t, 'translateX(' + -Math.max(0, Math.min(n * passo, total - 1760)) + 'px)');
    pintarAmbiente(l[n] && l[n].item ? l[n].item.media : ambiente || achar(P.fundo).media);
  }

  function abrirApp(a) {
    P.usos[a.id] = (P.usos[a.id] || 0) + 1;
    gravar();
    TV.abrir(a.id, abrirOuAvisar(a.nome, a.id));
  }

  // Antes de haver uso para contar, os apps que quase todo mundo abre vêm na frente.
  var PRIMEIROS = ['netflix', 'youtube', 'globoplay', 'prime video', 'disney+', 'hbo max', 'apple tv', 'spotify'], NA_DOCA = 7;
  function lugar(nome) { var i = PRIMEIROS.indexOf(nome.toLowerCase()); return i < 0 ? 99 : i; }

  function carregarPecas() {
    TV.apps(function (lista) {
      hub = null;
      lista = lista.filter(function (a) { if (a.id === TV.GAMING_HUB) { hub = a; return false; } return true; });
      lista.sort(function (a, b) {
        return (P.usos[b.id] || 0) - (P.usos[a.id] || 0) || lugar(a.nome) - lugar(b.nome) || (a.nome.toLowerCase() < b.nome.toLowerCase() ? -1 : 1);
      });
      var focoId = foco && foco.chave, doca = $('doca').querySelector('.pecas'), todos = $('todos').querySelector('.pecas');
      doca.innerHTML = todos.innerHTML = '';
      lista.forEach(function (a, i) {
        var e = el('peca foco');
        e.appendChild(face(a.nome, a.icone));
        e.appendChild(el('nome', a.nome));
        e.chave = a.id;
        e.acao = function () { abrirApp(a); };
        (i < NA_DOCA ? doca : todos).appendChild(e);
      });
      appsDaTv = lista;
      carregarTitulos();
      $('todos').style.display = lista.length > NA_DOCA ? '' : 'none';
      TV.entradas(function (hdmi) {
        entradas = hdmi;
        if (aba === 'jogos') montarFila();
        if (!folha) voltarFoco(focoId, doca.firstChild);   // as peças foram refeitas: o foco volta para a mesma
      });
    });
  }

  function voltarFoco(chave, senao) {
    var alvo = null;
    focaveis().forEach(function (e) { if (chave && e.chave === chave) alvo = e; });
    focar(alvo || senao || $('abas').firstChild);
  }

  // ---- Folhas: uma obra, receber fotos e ajustes

  var folha = '', chaveAntes = '', item = null;

  function abrirFolha(id) {
    chaveAntes = foco && foco.chave;
    folha = id;
    if (id === 'ajustes') montarAjustes(); else if (id === 'receber') montarReceber();
    $(id).className = 'folha aberta';
    aplicarClasses();
    focar(focaveis()[0]);
  }

  function fecharFolha() {
    $(folha).className = 'folha';
    folha = '';
    aplicarClasses();
    foco = null;
    montarInicio();   // idioma, aparência ou fotos podem ter mudado
    carregarTitulos();
    voltarFoco(chaveAntes, $('doca').querySelector('.foco'));
  }

  function linha(caixa, chave, texto, valor, acao) {
    var e = el('linha foco', texto);
    if (valor !== null) e.appendChild(el('valor', valor));
    e.chave = chave;
    e.acao = acao;
    caixa.appendChild(e);
    return e;
  }

  function abrirObra(o) {
    var f = $('obra'), l = f.querySelector('.linhas');
    item = o;
    f.querySelector('img').src = o.tv || o.largo || o.cartaz;
    f.querySelector('h1').textContent = o.titulo;
    f.querySelector('.sub').textContent = o.sub + (o.loja ? ' · ' + T('loja') : '');
    f.querySelector('.sinopse').textContent = o.sinopse || '';
    l.innerHTML = '';
    if (o.servico) {
      var app = Titulos.appDe(o.servico, appsDaTv);
      if (app) linha(l, 'app', T('abrirApp') + app.nome, null, function () { abrirApp(app); });
    } else linha(l, 'usar', T('usar'), null, function () { P.fundo = o.id; gravar(); fecharFolha(); avisar(T('usando')); });
    if (o.chave) {
      linha(l, 'remover', T('remover'), null, function () {
        Fotos.apagar(o.chave, function () { carregarFotos(function () { aberto.fotos = 0; chaveAntes = 'cartao-' + T('adicionar'); fecharFolha(); }); });
      });
    }
    linha(l, 'voltar', T('voltar'), null, fecharFolha);
    abrirFolha('obra');
    if (!o.tv && !o.largo) $('obra').className += ' em-pe';
  }

  function carregarFotos(pronto) { Fotos.listar(function (l) { recebidas = l; pronto(); }); }

  var recebendo = false;
  function montarReceber() {
    var f = $('receber'), d = f.querySelector('.dica'), l = f.querySelector('.linhas');
    f.querySelector('h1').textContent = T('adicionar');
    d.innerHTML = l.innerHTML = '';
    T('passos').forEach(function (p) { d.appendChild(el('', p, 'li')); });
    var c = linha(l, 'codigo', T('codigo'), T('digitar'), function () {
      if (recebendo) return;
      escrever(c, '', 6, function (codigo) {
        codigo = codigo.replace(/\D/g, '');
        if (!codigo) return;
        recebendo = true;
        avisar(T('procurando'), 60000);
        Fotos.receber(P.computador, codigo, function (i, n) { avisar(T('baixando') + (i + 1) + T('de') + n, 60000); }, function (r, n, chave) {
          recebendo = false;
          if (chave && chave !== P.tmdb) { P.tmdb = chave; gravar(); if (!n) avisar(T('chaveOk')); carregarTitulos(); if (!n) return; }
          avisar(r === 'ok' ? T('recebidas') + n : T('e_' + r));
          if (!n) return;
          carregarFotos(function () {
            aba = 'fotos';
            aberto.fotos = 1;
            chaveAntes = 'cartao-' + T('minhaFoto') + ' 1';
            if (folha === 'receber') fecharFolha(); else if (!folha) montarInicio();
          });
        });
      });
    });
    var p = linha(l, 'computador', T('computador'), P.computador || T('sozinho'), function () {
      escrever(p, P.computador, 15, function (v) { P.computador = /^\d+(\.\d+){3}$/.test(v) ? v : ''; gravar(); p.querySelector('.valor').textContent = P.computador || T('sozinho'); });
    });
  }

  function montarAjustes() {
    function simNao(v) { return T(v ? 'sim' : 'nao'); }
    var linhas = [
      ['aparencia', ['clara', 'escura'], T], ['posicao', ['topo', 'esquerda', 'centro', 'baixo'], T],
      ['relogio', [true, false], simNao], ['data', [true, false], simNao], ['legenda', [true, false], simNao], ['clima', [true, false], simNao],
      ['cidade', null, function (v) { return v ? v.nome : T('vazio'); }],
      ['frase', null, function (v) { return v || T('vazio'); }],
      ['espera', [1, 3, 5, 10, 20, 0], function (v) { return v ? v + T('min') : T('nunca'); }],
      ['depois', ['arte', 'ficar'], function (v) { return T(v === 'arte' ? 'paraArte' : 'ficar'); }],
      ['home', [true, false], simNao],
      ['idioma', ['pt', 'en'], function (v) { return v === 'pt' ? 'Português' : 'English'; }]
    ];
    var antes = folha === 'ajustes' && foco && foco.chave, caixa = $('ajustes').querySelector('.linhas');
    $('ajustes').querySelector('h1').textContent = T('ajustes');
    $('ajustes').querySelector('.dica').textContent = T('dica') + ' ' + T(P.tmdb ? 'fonteTmdb' : 'fonteLivre');
    caixa.innerHTML = '';
    aplicarClasses();
    linhas.forEach(function (l) {
      var e = linha(caixa, l[0], T(l[0]), l[2](P[l[0]]), null);
      if (l[1]) {
        e.mudar = function (passo) {
          var n = l[1].length, i = Math.max(0, l[1].indexOf(P[l[0]]));
          P[l[0]] = l[1][(i + passo + n) % n];
          gravar();
          if (l[0] === 'clima') atualizarClima();
          montarAjustes();
        };
        e.acao = function () { e.mudar(1); };
      } else {
        e.acao = function () {
          if (l[0] === 'frase') escrever(e, P.frase, 120, function (t) { P.frase = t; gravar(); montarAjustes(); });
          else escrever(e, P.cidade ? P.cidade.nome : '', 60, procurarCidade);
        };
      }
      if (e.chave === antes) focar(e);
    });
  }

  var campo = null;
  function escrever(onde, valor, maximo, salvarTexto) {
    campo = document.createElement('input');
    campo.type = 'text';
    campo.maxLength = maximo;
    campo.value = valor;
    onde.appendChild(campo);
    var este = campo;
    este.terminar = function (salvar) {
      if (campo !== este) return;
      campo = null;
      var texto = este.value.replace(/\s+/g, ' ').trim();
      este.blur();
      onde.removeChild(este);
      if (salvar) salvarTexto(texto);
    };
    este.onblur = function () { este.terminar(true); };
    este.focus();
  }

  function aplicarClasses() {
    document.body.className = P.aparencia + (folha ? ' com-folha' : '') + (bloqueada ? ' bloqueada' : '');
  }

  // ---- Bloqueio

  var bloqueada = false, ultimaTecla = new Date().getTime(), bloqueadaEm = 0, entregue = false;

  function bloquear() {
    if (campo) campo.terminar(true);
    if (folha) fecharFolha();
    bloqueada = true;
    entregue = false;
    bloqueadaEm = new Date().getTime();
    TV.protecaoDeTela(false);
    aplicarClasses();
    relogio();
  }

  function desbloquear() {
    bloqueada = false;
    ultimaTecla = new Date().getTime();
    TV.protecaoDeTela(true);
    aplicarClasses();
    relogio();
  }

  function irParaArte() { TV.modoArte(function (ok) { if (!ok) avisar(T('arteFalhou')); }); }

  /** A cada segundo. Escondido atrás de um app ou de um jogo, o Moldura não faz nada: nunca bloqueia por cima. */
  var minuto = -1;
  function pulso() {
    if (document.hidden) return;
    var agora = new Date(), t = agora.getTime();
    if (agora.getMinutes() !== minuto) {
      minuto = agora.getMinutes();
      relogio();
      if (minuto % 30 === 0) atualizarClima();
    }
    if (!bloqueada && !campo && P.espera && t - ultimaTecla >= P.espera * 60000) bloquear();
    if (bloqueada && !entregue && P.depois === 'arte' && t - bloqueadaEm >= 600000) {
      entregue = true;
      // Se a TV recusar, a proteção de tela e o desligamento automático dela voltam a valer: nada fica aceso a noite toda.
      TV.modoArte(function (ok) { if (!ok) TV.protecaoDeTela(true); });
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { TV.protecaoDeTela(true); return; }
    if (bloqueada) desbloquear();
    ultimaTecla = new Date().getTime();
    minuto = -1;
    pulso();
    carregarPecas();
  });

  // ---- Avisos, foco e controle

  var tempoAviso = null;
  function avisar(texto, ms) {
    var a = $('aviso');
    a.textContent = texto;
    a.className = 'visivel';
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(function () { a.className = ''; }, ms || 5000);
  }

  var foco = null;
  function focaveis() { return [].slice.call($(folha || 'inicio').querySelectorAll('.foco')); }

  function focar(e) {
    if (!e) return;
    if (foco) foco.className = foco.className.replace(/ aqui\b/g, '');
    foco = e;
    e.className += ' aqui';
    if (folha) return;
    $('hora').className = /\bbotao\b/.test(e.className) ? 'some' : '';   // o nome do botão aparece ali
    if (e.aba) trocarAba(e.aba);
    if (/\bcartao\b/.test(e.className)) abrirCartao([].indexOf.call(e.parentNode.children, e));
    // Da galeria à dock tudo cabe na tela; só a lista de todos os apps rola.
    var t = $('todos');
    mover($('inicio'), 'translateY(' + -(t.contains(e) ? t.offsetTop + e.offsetTop - 420 : 0) + 'px)');
  }

  function centro(e) { var r = e.getBoundingClientRect(); return (r.left + r.right) / 2; }
  function maisPerto(lista, x) {
    return lista.reduce(function (a, b) { return !a || Math.abs(centro(b) - x) < Math.abs(centro(a) - x) ? b : a; }, null);
  }

  /** Para os lados, o irmão. Para cima e para baixo, a faixa vizinha; dentro de "todos", a linha vizinha. */
  function andar(dx, dy) {
    if (dx || folha) {
      var l = focaveis().filter(function (e) { return e.parentNode === foco.parentNode; }), v = l[l.indexOf(foco) + (dx || dy)];
      if (dx && v && v.offsetTop !== foco.offsetTop) v = null;
      if (v && !(folha && dx)) focar(v);
      return;
    }
    var x = centro(foco), faixas = [], linhas = {}, i;
    ['botoes', 'abas', 'fila', 'doca'].forEach(function (id) {
      var f = [].slice.call($(id).querySelectorAll('.foco'));
      if (f.length) faixas.push({id: id, f: f});
    });
    [].forEach.call($('todos').querySelectorAll('.foco'), function (e) {
      if (!linhas[e.offsetTop]) faixas.push(linhas[e.offsetTop] = {id: '', f: []});
      linhas[e.offsetTop].f.push(e);
    });
    for (i = 0; i < faixas.length; i++) if (faixas[i].f.indexOf(foco) >= 0) break;
    var alvo = faixas[i + dy];
    if (!alvo) return;
    focar(alvo.id === 'fila' ? alvo.f[aberto[aba]] : alvo.id === 'abas' ? $('abas').querySelector('.ativa') : maisPerto(alvo.f, x));
  }

  document.addEventListener('keydown', function (ev) {
    var k = ev.keyCode, voltar = k === 10009 || k === 27;
    ultimaTecla = new Date().getTime();
    if (bloqueada) { ev.preventDefault(); desbloquear(); return; }
    if (campo) {
      if (k === 13 || k === 65376) { ev.preventDefault(); campo.terminar(true); }
      if (voltar || k === 65385) { ev.preventDefault(); campo.terminar(false); }
      return;
    }
    if (k === 37 || k === 39) {
      ev.preventDefault();
      if (!foco) return;
      if (foco.mudar) foco.mudar(k === 37 ? -1 : 1); else andar(k === 37 ? -1 : 1, 0);
    } else if (k === 38 || k === 40) { ev.preventDefault(); if (foco) andar(0, k === 38 ? -1 : 1);
    } else if (k === 13) { ev.preventDefault(); if (foco && foco.acao) foco.acao();
    } else if (voltar) { ev.preventDefault(); if (folha) fecharFolha(); else TV.sair(); }
  });

  // No navegador do computador, a tela de 1920x1080 encolhe para caber na janela. Na TV a escala é 1.
  function caber() {
    if (TV.real) return;
    var e = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    mover($('palco'), 'scale(' + e + ')');
  }
  window.addEventListener('resize', caber);
  document.addEventListener('mousemove', function () { ultimaTecla = new Date().getTime(); });
  document.addEventListener('click', function (ev) {
    if (bloqueada) { desbloquear(); return; }
    var e = ev.target;
    while (e && e !== document.body && !/\bfoco\b/.test(e.className)) e = e.parentNode;
    if (e && e !== document.body && !campo) { focar(e); if (e.acao) e.acao(); }
  });

  caber();
  aplicarClasses();
  carregarFotos(function () {
    montarInicio();
    carregarPecas();
  });
  atualizarClima();
  setInterval(pulso, 1000);
  // As fontes chegam depois do primeiro desenho do canvas.
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('300 40px Inter'), document.fonts.load('600 40px Inter')]).then(relogio, function () {});
  }

  window.Moldura = {preferencias: P, bloquear: bloquear, pulso: pulso, bloqueada: function () { return bloqueada; },
    envelhecer: function (ms) { ultimaTecla -= ms; bloqueadaEm -= ms; }};   // para testes
})();
