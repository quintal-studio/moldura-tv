/* O Estúdio: desenha a tela, manda para a TV e ajusta o sensor. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const obra = {tipo: 'obra', id: OBRAS[0].id, imagem: null, frase: '', posicao: 'topo'};

  function carregar(url) {
    return new Promise((ok, falha) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => falha(new Error('Não consegui abrir a imagem.'));
      i.src = url;
    });
  }

  function pintar(c, w, h, imagem) {
    Cenas.pintarFundo(c, w, h, imagem);
    Cenas.pintarTexto(c, w, h, {...obra, imagem, agora: null});
  }

  function previa() {
    pintar($('previa').getContext('2d'), 1280, 720, obra.imagem);
    document.querySelectorAll('.galeria button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tipo === obra.tipo && b.dataset.id === obra.id)));
    $('apagar').disabled = obra.tipo !== 'foto';
  }

  async function escolher(tipo, id) {
    obra.tipo = tipo;
    obra.id = id;
    const i = await carregar(tipo === 'obra' ? '/arte/' + id + '.jpg' : '/foto/' + id + '.jpg');
    if (obra.tipo === tipo && obra.id === id) { obra.imagem = i; previa(); }
  }

  function recado(texto, erro) {
    $('recado').textContent = texto;
    $('recado').className = erro ? 'erro' : '';
  }

  async function chamar(acao, corpo) {
    let r;
    try {
      r = await fetch('/api/' + acao, {method: 'POST', headers: {'X-Moldura': '1'}, body: corpo instanceof Blob ? corpo : JSON.stringify(corpo || {})});
    } catch (e) {
      throw new Error('O Estúdio foi fechado. Abra de novo com: python3 moldura.py');
    }
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro);
    return d;
  }

  /** Liga um botão a uma ação demorada: um pedido por vez, e o resultado sempre no recado. */
  function ligar(id, durante, fazer) {
    $(id).addEventListener('click', async () => {
      $(id).disabled = true;
      recado(durante);
      try { recado(await fazer()); } catch (e) { recado(e.message, true); }
      $(id).disabled = false;
    });
  }

  function emJpeg(w, h, pintar, qualidade) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    pintar(c.getContext('2d'));
    return new Promise((ok, falha) => c.toBlob((b) => b ? ok(b) : falha(new Error('Não consegui gerar a imagem.')), 'image/jpeg', qualidade));
  }

  /** A imagem na maior qualidade que existe: a do museu, recortada como na prévia, ou a foto em 4K. */
  async function emAlta() {
    if (obra.tipo === 'foto') return {imagem: obra.imagem, alta: true};
    const o = OBRAS.find((x) => x.id === obra.id);
    try {
      const i = await carregar('/original/' + o.id + '.jpg'), [x, y, w, h] = o.corte;
      const c = document.createElement('canvas');
      c.width = 3840;
      c.height = 2160;
      const t = c.getContext('2d');
      t.imageSmoothingQuality = 'high';
      t.drawImage(i, x * i.naturalWidth, y * i.naturalHeight, w * i.naturalWidth, h * i.naturalHeight, 0, 0, 3840, 2160);
      return {imagem: c, alta: true};
    } catch (e) {
      return {imagem: obra.imagem, alta: false};
    }
  }

  function miniatura(tipo, id, url, nome) {
    const b = document.createElement('button'), i = document.createElement('img');
    b.dataset.tipo = tipo;
    b.dataset.id = id;
    b.title = nome;
    i.src = url;
    i.alt = nome;
    i.loading = 'lazy';
    b.append(i);
    b.onclick = () => escolher(tipo, id).catch((e) => recado(e.message, true));
    return b;
  }

  let temFotos = false, temChave = false;
  async function mostrarFotos() {
    const {fotos} = await chamar('fotos');
    $('fotos').replaceChildren(...fotos.map((id, n) => miniatura('foto', id, '/foto/media/' + id + '.jpg', 'Minha foto ' + (n + 1))));
    temFotos = fotos.length > 0;
    $('levar').disabled = !temFotos && !temChave;
    return fotos;
  }

  $('obras').append(...OBRAS.map((o) => miniatura('obra', o.id, '/arte/media/' + o.id + '.jpg', o.titulo.pt + ', ' + o.autor)));
  $('frase').oninput = () => { obra.frase = $('frase').value.trim(); previa(); };
  $('posicao').onchange = () => { obra.posicao = $('posicao').value; previa(); };

  $('foto').onchange = async () => {
    const arquivos = [...$('foto').files], falhas = [];
    let ultima = '';
    $('foto').value = '';
    for (const [n, f] of arquivos.entries()) {
      recado('Preparando foto ' + (n + 1) + ' de ' + arquivos.length + '…');
      const url = URL.createObjectURL(f);
      try {
        const i = await carregar(url).catch(() => { throw new Error('o navegador não abre esse formato'); });
        const partes = [];
        for (const [w, h, q] of [[3840, 2160, .92], [1920, 1080, .85], [1040, 585, .8]]) partes.push(await emJpeg(w, h, (c) => Cenas.pintarFundo(c, w, h, i), q));
        const cab = new DataView(new ArrayBuffer(12));
        partes.forEach((p, k) => cab.setUint32(k * 4, p.size));
        ultima = (await chamar('guardar-foto', new Blob([cab, ...partes]))).id;
      } catch (e) { falhas.push(f.name + ' (' + e.message + ')'); }
      URL.revokeObjectURL(url);
    }
    try {
      await mostrarFotos();
      if (ultima) await escolher('foto', ultima);
      if (falhas.length) recado('Não entraram: ' + falhas.join(', ') + '. Use JPEG, PNG ou WebP.', true);
      else recado(arquivos.length === 1 ? 'Foto adicionada.' : arquivos.length + ' fotos adicionadas.');
    } catch (e) { recado(e.message, true); }
  };

  $('apagar').onclick = async () => {
    if (!confirm('Apagar esta foto do Estúdio? O arquivo que você adicionou continua no seu computador.')) return;
    try {
      await chamar('apagar-foto', {id: obra.id});
      await mostrarFotos();
      await escolher('obra', OBRAS[0].id);
      recado('Foto apagada do Estúdio.');
    } catch (e) { recado(e.message, true); }
  };

  ligar('salvar-chave', 'Conferindo a chave…', async () => {
    const chave = $('chave').value.trim();
    await chamar('chave-tmdb', {chave});
    $('chave').value = '';
    await situacao();
    return chave ? 'Chave salva. Clique em Enviar para o app da TV e digite o código na TV.' : 'Chave apagada.';
  });

  let olhando = 0;
  ligar('levar', 'Abrindo o envio…', async () => {
    const d = await chamar('abrir-envio');
    $('codigo').hidden = false;
    $('numero').textContent = d.codigo;
    $('levadas').textContent = 'Vale por 10 minutos. Endereço deste computador: ' + d.endereco;
    clearInterval(olhando);
    olhando = setInterval(async () => {
      const s = await chamar('envio').catch(() => ({aberto: false, levadas: 0}));
      if (s.levadas) $('levadas').textContent = s.levadas < s.total ? 'A TV recebeu ' + s.levadas + ' de ' + s.total + '…' : 'Pronto: a TV recebeu todas as fotos.';
      else if (s.levou_chave && !s.total) $('levadas').textContent = 'Pronto: a TV recebeu a chave.';
      if (!s.aberto) { clearInterval(olhando); if (!s.levadas) $('codigo').hidden = true; }
    }, 1500);
    return '';
  });

  ligar('enviar', 'Preparando a imagem em 4K…', async () => {
    const {imagem, alta} = await emAlta();
    const r = await chamar('enviar', await emJpeg(3840, 2160, (c) => pintar(c, 3840, 2160, imagem), .92));
    return (r.id ? 'Na TV. Ela já é a tela do Modo Arte.' : 'Enviada. Se não aparecer, procure em Minhas fotos, no Modo Arte.')
      + (alta ? '' : ' O site do museu não respondeu, então foi a versão Full HD.');
  });
  ligar('procurar', 'Procurando TVs Samsung na rede…', async () => {
    const {tvs} = await chamar('procurar');
    const tv = tvs.find((t) => t.frame) || tvs[0];
    if (!tv) throw new Error('Nenhuma TV respondeu. Ligue a TV e confira se ela está na mesma rede.');
    $('ip').value = tv.ip;
    return 'Encontrei ' + tv.nome + ' (' + tv.modelo + '). Agora clique em Conectar.';
  });
  ligar('conectar', 'Olhe para a TV e escolha Permitir…', async () => {
    const d = await chamar('conectar', {ip: $('ip').value.trim()});
    await situacao();
    return 'Conectado a ' + d.nome + '.';
  });

  const ROTULOS = {off: 'Nunca', 1: 'Baixa', 2: 'Média', 3: 'Alta'};
  function tempo(v) { return v === 'off' ? 'Nunca' : v < 60 ? v + ' minutos' : v / 60 + (v === '60' ? ' hora' : ' horas'); }
  function preencher(id, valores, atual, rotulo) {
    if (atual && !valores.includes(atual)) valores = [atual, ...valores];
    $(id).replaceChildren(...valores.map((v) => new Option(rotulo(v), v, false, v === atual)));
  }
  function mostrarSensor(a) {
    if (!a.motion_timer && !a.motion_sensitivity) throw new Error('Esta TV não informou os ajustes do sensor. Mude-os nas configurações do Modo Arte.');
    const t = a.motion_timer || {}, s = a.motion_sensitivity || {};
    preencher('motion_timer', t.valores || ['off', '5', '15', '30', '60', '120', '240'], t.valor, tempo);
    preencher('motion_sensitivity', s.valores || ['1', '2', '3'], s.valor, (v) => ROTULOS[v] || v);
    $('motion_timer').disabled = !a.motion_timer;
    $('motion_sensitivity').disabled = !a.motion_sensitivity;
    $('sensor').disabled = false;
  }
  ligar('ler', 'Lendo os ajustes…', async () => { mostrarSensor((await chamar('ajustes')).ajustes); return 'Ajustes lidos da TV.'; });
  ligar('aplicar', 'Aplicando…', async () => {
    const d = {};
    ['motion_timer', 'motion_sensitivity'].forEach((k) => { if (!$(k).disabled && $(k).value) d[k] = $(k).value; });
    mostrarSensor((await chamar('ajustar', d)).ajustes);
    // O que vale é o que a TV respondeu depois.
    const mudou = Object.keys(d).every((k) => $(k).value === d[k]);
    if (!mudou) throw new Error('A TV manteve os valores antigos. Mude-os nas configurações do Modo Arte.');
    return 'Sensor ajustado.';
  });
  ligar('arte', 'Ligando o Modo Arte…', async () => { await chamar('modo-arte'); return 'Modo Arte ligado.'; });

  async function situacao() {
    const d = await chamar('situacao');
    if (d.ip) $('ip').value = d.ip;
    temChave = d.tem_chave;
    $('tem-chave').textContent = temChave ? '(salva)' : '(opcional)';
    $('levar').disabled = !temFotos && !temChave;
    $('situacao').textContent = d.pareada ? 'TV: ' + (d.nome || d.ip) : 'Nenhuma TV conectada';
  }

  escolher('obra', obra.id).catch((e) => recado(e.message, true));
  mostrarFotos().catch((e) => recado(e.message, true));
  situacao().catch((e) => recado(e.message, true));
  document.fonts.load('400 40px Inter').then(previa);
})();
