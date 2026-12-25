/* O que o app da TV e o Estúdio desenham igual: a imagem enquadrada na tela e o texto por cima. ES5. */
var Cenas = (function () {
  'use strict';

  /** A imagem preenchendo a tela. Uma foto em pé aparece inteira, com ela mesma desfocada atrás. */
  function pintarFundo(c, w, h, img) {
    c.save();
    if (!img) {
      var g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#3B4A5E');
      g.addColorStop(1, '#141920');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.restore();
      return;
    }
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    function por(tela, tw, th, e) { tela.drawImage(img, (tw - iw * e) / 2, (th - ih * e) / 2, iw * e, ih * e); }
    c.imageSmoothingQuality = 'high';
    if (iw / ih < 1.2) {
      var p = document.createElement('canvas'), q = document.createElement('canvas');
      p.width = 16; p.height = 9;
      q.width = 128; q.height = 72;
      por(p.getContext('2d'), 16, 9, Math.max(16 / iw, 9 / ih));
      q.getContext('2d').drawImage(p, 0, 0, 128, 72);
      c.drawImage(q, 0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.fillRect(0, 0, w, h);
      por(c, w, h, h / ih);
    } else por(c, w, h, Math.max(w / iw, h / ih));
    c.restore();
  }

  var DIAS = {
    pt: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };
  var MESES = {
    pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };

  function hora(d) {
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function data(d, idioma) {
    var l = idioma === 'en' ? 'en' : 'pt';
    return l === 'en' ? DIAS.en[d.getDay()] + ', ' + MESES.en[d.getMonth()] + ' ' + d.getDate()
      : DIAS.pt[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES.pt[d.getMonth()];
  }

  /** Quebra a frase em até três linhas; o que sobra termina em reticências. */
  function linhas(c, texto, largura) {
    var palavras = String(texto).split(/\s+/), saida = [], atual = '';
    for (var i = 0; i < palavras.length; i++) {
      var teste = atual ? atual + ' ' + palavras[i] : palavras[i];
      if (atual && c.measureText(teste).width > largura) { saida.push(atual); atual = palavras[i]; } else atual = teste;
    }
    if (atual) saida.push(atual);
    if (saida.length > 3) { saida = saida.slice(0, 3); saida[2] += '…'; }
    return saida;
  }

  /**
   * O que se lê por cima do fundo. o: {posicao: 'topo' | 'esquerda' | 'centro' | 'baixo', agora: Date ou null (sem relógio),
   * mostrarData, clima: texto, frase, idioma, imagem, legenda, dx, dy (deslocamento contra marcas na tela)}.
   */
  function pintarTexto(c, w, h, o) {
    var itens = [], u = h / 1080, topo = o.posicao === 'topo', centro = topo || o.posicao === 'centro', i, total = 0;
    var relogio = o.agora && {t: hora(o.agora), tam: 232, peso: 600, alt: topo ? 212 : 196};
    if (relogio && !topo) itens.push(relogio);
    var sub = [];
    if (o.agora && o.mostrarData) sub.push(data(o.agora, o.idioma));
    if (o.clima) sub.push(o.clima);
    if (sub.length) itens.push({t: sub.join('   '), tam: 40, peso: 600, alt: topo ? 48 : 72});
    if (relogio && topo) itens.push(relogio);
    if (o.frase) {
      c.font = '400 ' + 44 * u + 'px Inter, sans-serif';
      var ls = linhas(c, o.frase, w * 0.36);
      for (i = 0; i < ls.length; i++) itens.push({t: ls[i], tam: 44, peso: 400, alt: i ? 60 : 84});
    }
    if (o.legenda) {
      c.save();
      c.textAlign = 'right';
      c.fillStyle = 'rgba(255,255,255,.94)';
      c.shadowColor = 'rgba(0,0,0,.75)';
      c.shadowBlur = 14 * u;
      c.font = '600 ' + 26 * u + 'px Inter, sans-serif';
      c.fillText(o.legenda[0], w - 80 * u, h - 100 * u);
      c.font = '400 ' + 22 * u + 'px Inter, sans-serif';
      c.fillText(o.legenda[1], w - 80 * u, h - 66 * u);
      c.restore();
    }
    if (!itens.length) return;
    for (i = 0; i < itens.length; i++) total += itens[i].alt * u;

    var margem = 110 * u;
    var x = (centro ? w / 2 : margem) + (o.dx || 0) * u;
    var y = (topo ? margem * 0.8 : o.posicao === 'baixo' ? h - margem - total : (h - total) / 2) + (o.dy || 0) * u;
    c.save();
    if (o.imagem) {
      // Uma foto pode ser clara: escurece só o lado do texto.
      var g = centro ? c.createRadialGradient(w / 2, topo ? h * 0.2 : h / 2, 0, w / 2, topo ? h * 0.2 : h / 2, w * 0.45) : c.createLinearGradient(0, 0, w * 0.62, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.42)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
    c.textAlign = centro ? 'center' : 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#FFFFFF';
    for (i = 0; i < itens.length; i++) {
      y += itens[i].alt * u;
      c.font = itens[i].peso + ' ' + itens[i].tam * u + 'px Inter, sans-serif';
      c.fillText(itens[i].t, x - (itens[i].tam > 200 && !centro ? 14 * u : 0), y);
    }
    c.restore();
  }

  return {pintarFundo: pintarFundo, pintarTexto: pintarTexto, hora: hora, data: data};
})();
if (typeof module !== 'undefined') module.exports = Cenas;
