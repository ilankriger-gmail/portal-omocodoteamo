// Script do jogo dos estados (roda no navegador). Fica como texto porque a página é servida
// como HTML puro, fora do React. Regras para editar: nada de crase nem de "${" aqui dentro,
// porque o arquivo todo é um template string. Som, confete e tela cheia são os mesmos do jogo
// dos órgãos (src/lib/jogos/orgaos/cliente.ts).

export const CLIENTE = String.raw`
(function () {
  'use strict';

  var J = window.JOGO;      // { w, h, ufs, faixas, niveis }
  var doc = document;
  var palco = doc.getElementById('palco');

  function $(id) { return doc.getElementById(id); }
  function cria(tag, classe, html) {
    var e = doc.createElement(tag);
    if (classe) e.className = classe;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function limita(v, a, b) { return v < a ? a : v > b ? b : v; }
  function milhar(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function reais(v) { return 'R$ ' + milhar(v); }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  // 120 -> "2 minutos" (tela inicial); 90 -> "90 segundos"
  function textoTempo(t) {
    if (t % 60 === 0) { var m = t / 60; return m + (m === 1 ? ' minuto' : ' minutos'); }
    return t + ' segundos';
  }
  // 120 -> "2 min", 90 -> "1:30", 45 -> "45 s" (botões dos ajustes)
  function rotTempo(t) {
    if (!t) return 'Sem tempo';
    if (t % 60 === 0) return (t / 60) + ' min';
    return t < 60 ? t + ' s' : Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }
  function vibra(v) { try { if (navigator.vibrate) navigator.vibrate(v); } catch (e) {} }
  function embaralha(v) {
    for (var i = v.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = v[i]; v[i] = v[j]; v[j] = t;
    }
    return v;
  }
  // Diminui a letra até o texto (um <span> dentro de "el") caber na largura.
  function encaixar(el, largura, maior, menor) {
    var f = maior, miolo = el.firstChild;
    el.style.fontSize = f + 'px';
    while (f > menor && miolo && miolo.offsetWidth > largura) { f -= 1; el.style.fontSize = f + 'px'; }
  }

  var POR_UF = {};
  J.ufs.forEach(function (u) { POR_UF[u.uf] = u; });
  // Contorno de cada UF em números (com o mapa aumentado, serve para achar a parte do estado que
  // aparece na tela): aneis = [x, y, x, y, ...] de cada pedaço; cx = caixa do estado.
  J.ufs.forEach(function (u) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    u.aneis = u.d.split('M').filter(Boolean).map(function (r) {
      var v = r.match(/-?[0-9.]+/g).map(Number);
      for (var i = 0; i + 1 < v.length; i += 2) {
        x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]);
        y0 = Math.min(y0, v[i + 1]); y1 = Math.max(y1, v[i + 1]);
      }
      return v;
    });
    u.cx = { x0: x0, y0: y0, x1: x1, y1: y1 };
  });
  var TODAS = J.ufs.map(function (u) { return u.uf; }).filter(function (uf) { return uf !== 'DF'; });

  var IC_OK = '<svg class="ic ic-ok" viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
  var IC_NO = '<svg class="ic ic-no" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ------------------------------------------------------------ ajustes salvos
  var PREMIOS = [50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 2500, 3000, 5000, 10000];
  var SOBES = [0, 50, 100, 200, 500];
  var QTDS = [5, 8, 10, 12, 15];
  var TEMPOS = [0, 60, 90, 120, 180];
  var QUASE = [0].concat(PREMIOS);
  // Tamanho do mapa no jogo ("+" e "−"), em % do encaixe. Para no 120%: aí cada estado ainda mostra
  // pelo menos uns 60% dele; em 130%, Roraima e Rio Grande do Sul ficariam com só um terço.
  var ZOOMS = [100, 110, 120];
  var GUARDA = 'jogo-estados-4';
  // premio = quanto vale acertar todos (R$ 1.000); errou1 / errou2 = quanto leva quem acerta todos
  //   menos 1 / menos 2 (com 10 estados: 9 acertos = R$ 200, 8 acertos = R$ 100; 0 = nada)
  // sobe = quanto o prêmio de acertar todos sobe para a próxima pessoa quando ninguém leva os 10,
  //   até "teto" (padrão: não sobe, já começa em R$ 1.000)
  // qtd = quantos estados; primeiro = UF que abre todas as rodadas ('' = sorteado, o padrão)
  // nasceu = o último estado é onde a pessoa nasceu (padrão: não, também é sorteado)
  // tempo = segundos que a pessoa tem para pôr todos os nomes (0 = sem tempo)
  // mapa = tamanho do mapa no jogo, em % (100 = de cima a baixo da tela; mais que isso corta as pontas)
  var cfg = { premio: 1000, sobe: 0, teto: 1000, errou1: 200, errou2: 100, qtd: 10, nivel: 'medio', primeiro: '', nasceu: false, tempo: 120, som: true, mapa: 100 };

  var MAX_DEGRAUS = 12;
  function normalizarEscada() {
    cfg.premio = limita(Math.round(cfg.premio) || 1000, 1, 1000000);
    cfg.sobe = limita(Math.round(cfg.sobe) || 0, 0, 1000000);
    cfg.teto = limita(Math.round(cfg.teto) || cfg.premio, 1, 100000000);
    if (cfg.sobe > 0) cfg.teto = Math.min(cfg.teto, cfg.premio + (MAX_DEGRAUS - 1) * cfg.sobe);
    // quem acerta mais nunca leva menos: todos >= errou 1 >= errou 2
    cfg.errou1 = limita(Math.round(cfg.errou1) || 0, 0, cfg.premio);
    cfg.errou2 = limita(Math.round(cfg.errou2) || 0, 0, cfg.errou1);
  }
  function escada() {
    var v = [cfg.premio], x = cfg.premio;
    while (cfg.sobe > 0 && x < cfg.teto && v.length < MAX_DEGRAUS) {
      x = Math.min(x + cfg.sobe, cfg.teto);
      v.push(x);
    }
    return v;
  }
  // próximo valor da lista, para cima ou para baixo (fica onde está se não tiver)
  function passoEm(lista, v, mais) {
    var i;
    if (mais) { for (i = 0; i < lista.length; i++) if (lista[i] > v) return lista[i]; return v; }
    for (i = lista.length - 1; i >= 0; i--) if (lista[i] < v) return lista[i];
    return v;
  }
  function opcoesTeto() {
    var lim = cfg.premio + (MAX_DEGRAUS - 1) * cfg.sobe;
    return PREMIOS.filter(function (v) { return cfg.sobe > 0 && v > cfg.premio && v <= lim; });
  }

  (function () {
    try {
      var salvo = JSON.parse(localStorage.getItem(GUARDA) || 'null');
      if (!salvo) {
        // Ajustes das versões anteriores: aproveita o que dá, menos o prêmio (agora já começa em
        // R$ 1.000, com R$ 200 e R$ 100 para quem erra 1 ou 2). Na -2 e na -1 o tempo também era
        // outro (por estado) e o primeiro e o último eram fixos (agora tudo é sorteado).
        var velhas = ['jogo-estados-3', 'jogo-estados-2', 'jogo-estados-1'];
        for (var k = 0; k < velhas.length && !salvo; k++) {
          salvo = JSON.parse(localStorage.getItem(velhas[k]) || 'null');
          if (salvo && k > 0) { delete salvo.tempo; delete salvo.primeiro; delete salvo.nasceu; }
        }
        if (salvo) { delete salvo.premio; delete salvo.sobe; delete salvo.teto; }
      }
      if (salvo) for (var c in cfg) if (typeof salvo[c] === typeof cfg[c]) cfg[c] = salvo[c];
    } catch (e) {}
    // Também dá para ajustar pelo endereço:
    // ?premio=1000&errou1=200&errou2=100&sobe=0&teto=1000&qtd=10&nivel=medio&tempo=120&primeiro=sorteado&nasceu=0&mapa=100
    try {
      var q = new URLSearchParams(location.search), n;
      n = parseInt(q.get('premio'), 10); if (n > 0 && n <= 1000000) cfg.premio = n;
      n = parseInt(q.get('errou1'), 10); if (n >= 0 && n <= 1000000) cfg.errou1 = n;
      n = parseInt(q.get('errou2'), 10); if (n >= 0 && n <= 1000000) cfg.errou2 = n;
      n = parseInt(q.get('sobe'), 10); if (n >= 0 && n <= 1000000) cfg.sobe = n;
      n = parseInt(q.get('teto'), 10); if (n > 0 && n <= 100000000) cfg.teto = n;
      n = parseInt(q.get('qtd'), 10); if (n > 0) cfg.qtd = n;
      n = parseInt(q.get('tempo'), 10); if (n >= 0 && n <= 600) cfg.tempo = n;
      if (q.get('nivel')) cfg.nivel = q.get('nivel');
      if (q.get('primeiro') !== null) cfg.primeiro = q.get('primeiro').toUpperCase() === 'SORTEADO' ? '' : q.get('primeiro').toUpperCase();
      if (q.get('nasceu') === '1' || q.get('nasceu') === '0') cfg.nasceu = q.get('nasceu') === '1';
      n = parseInt(q.get('mapa'), 10); if (n > 0) cfg.mapa = n;
    } catch (e) {}
    if (!J.niveis.some(function (v) { return v.id === cfg.nivel; })) cfg.nivel = 'medio';
    if (cfg.primeiro && !POR_UF[cfg.primeiro]) cfg.primeiro = '';
    cfg.qtd = limita(Math.round(cfg.qtd) || 10, 3, 20);
    cfg.tempo = limita(Math.round(cfg.tempo) || 0, 0, 600);
    cfg.mapa = limita(Math.round(cfg.mapa) || 100, ZOOMS[0], ZOOMS[ZOOMS.length - 1]);
    normalizarEscada();
  })();

  function salvar() { try { localStorage.setItem(GUARDA, JSON.stringify(cfg)); } catch (e) {} }
  function nivelAtual() { return J.niveis.filter(function (v) { return v.id === cfg.nivel; })[0]; }

  // Degrau = em que ponto da escada do prêmio a rodada está (0 = primeira pessoa). Fica na
  // sessão da aba: recarregar a página no meio da gravação não perde o valor.
  var degrau = 0;
  var valendo = cfg.premio;
  function assinatura() { return cfg.premio + '/' + cfg.sobe + '/' + cfg.teto; }
  function salvarDegrau() {
    try { sessionStorage.setItem('jogo-estados-escada', JSON.stringify({ s: assinatura(), d: degrau })); } catch (e) {}
  }
  (function () {
    try {
      var e = JSON.parse(sessionStorage.getItem('jogo-estados-escada') || 'null');
      if (e && e.s === assinatura()) degrau = limita(e.d | 0, 0, escada().length - 1);
    } catch (e) {}
  })();
  function manterValor(valor) {
    var e = escada(), d = 0;
    for (var i = 0; i < e.length; i++) if (e[i] <= valor) d = i;
    degrau = d;
  }

  // ------------------------------------------------------------ sons (sintetizados, sem arquivos)
  var som = (function () {
    var ac = null, saida = null, chiado = null;
    function ctx() {
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { ac = new C(); } catch (e) { return null; }
        saida = ac.createGain();
        saida.gain.value = 0.55;
        saida.connect(ac.destination);
      }
      if (ac.state === 'suspended' && ac.resume) {
        try { var r = ac.resume(); if (r && r.catch) r.catch(function () {}); } catch (e) {}
      }
      return ac;
    }
    function nota(f, ini, dur, tipo, vol, fFim) {
      if (!cfg.som) return;
      var a = ctx();
      if (!a) return;
      var t = a.currentTime + (ini || 0);
      var o = a.createOscillator(), g = a.createGain();
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (fFim) o.frequency.exponentialRampToValueAtTime(fFim, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(saida);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    function ruido(ini, dur, vol, freq) {
      if (!cfg.som) return;
      var a = ctx();
      if (!a) return;
      if (!chiado) {
        chiado = a.createBuffer(1, a.sampleRate, a.sampleRate);
        var d = chiado.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var t = a.currentTime + (ini || 0);
      var s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = chiado;
      fl.type = 'bandpass';
      fl.frequency.value = freq || 1800;
      fl.Q.value = 0.8;
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl);
      fl.connect(g);
      g.connect(saida);
      s.start(t);
      s.stop(t + dur + 0.05);
    }
    return {
      acorda: function () { if (cfg.som) ctx(); },
      pega: function () { nota(520, 0, 0.09, 'sine', 0.22, 820); },
      encaixe: function () { nota(330, 0, 0.11, 'triangle', 0.4, 170); ruido(0, 0.05, 0.16, 2600); },
      volta: function () { nota(420, 0, 0.16, 'sine', 0.16, 210); },
      vira: function () { ruido(0, 0.09, 0.14, 3200); nota(360, 0.02, 0.14, 'triangle', 0.26, 760); },
      trava: function () { nota(196, 0, 0.09, 'square', 0.13); nota(147, 0.1, 0.14, 'square', 0.13); },
      pronto: function () { nota(784, 0, 0.14, 'triangle', 0.25); nota(1047, 0.11, 0.24, 'triangle', 0.25); },
      rufo: function (dur) { for (var t = 0; t < dur; t += 0.045) ruido(t, 0.06, 0.06 + 0.1 * t / dur, 900); },
      certo: function (n) {
        var f = 660 * Math.pow(2, Math.min(n, 14) / 12);
        nota(f, 0, 0.32, 'triangle', 0.34);
        nota(f * 1.5, 0.05, 0.36, 'sine', 0.2);
      },
      errado: function () { nota(150, 0, 0.42, 'sawtooth', 0.28, 96); nota(101, 0, 0.42, 'square', 0.16, 70); },
      vitoria: function () {
        [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { nota(f, i * 0.11, 0.3, 'triangle', 0.32); });
        [523, 659, 784, 1047].forEach(function (f) { nota(f, 0.8, 1.2, 'sine', 0.16); });
      },
      derrota: function () {
        [392, 370, 349, 311].forEach(function (f, i) {
          nota(f, i * 0.3, i === 3 ? 0.9 : 0.3, 'sawtooth', 0.16, i === 3 ? 290 : f * 0.97);
        });
      },
      // uma faixa da escada do prêmio acendeu
      moeda: function () { nota(988, 0, 0.08, 'square', 0.11); nota(1319, 0.07, 0.42, 'square', 0.11); },
      // ganhou uma faixa de baixo (não os R$ 1.000): festa menor
      quase: function () {
        [523, 659, 784, 1047].forEach(function (f, i) { nota(f, i * 0.1, 0.28, 'triangle', 0.3); });
        nota(1047, 0.42, 0.9, 'sine', 0.14);
      },
      bip: function (alto) { nota(alto ? 1175 : 587, 0, alto ? 0.5 : 0.16, 'square', 0.16); },
      tic: function (forte) { nota(forte ? 1400 : 1000, 0, 0.05, 'square', forte ? 0.16 : 0.1); },
      alarme: function () { for (var i = 0; i < 3; i++) nota(880, i * 0.16, 0.12, 'square', 0.2); }
    };
  })();

  // ------------------------------------------------------------ palco: sempre deitado
  // O palco tem 1000 de altura e de 1333 a 2400 de largura, e é escalado para caber na
  // tela. Celular em pé: o palco gira 90 graus, então o jogo continua na horizontal.
  var MARGEM = 28;
  var G = { W: 0, esc: 1, ox: 0, oy: 0, girar: false, vw: 0, ex: 0, ey: 0 };
  var dedo = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

  function medir() {
    var r = $('area').getBoundingClientRect();
    var vw = r.width, vh = r.height;
    if (!vw || !vh) return;
    var girar = dedo && vh > vw;
    var lw = girar ? vh : vw, lh = girar ? vw : vh;
    var W = limita(Math.round(1000 * lw / lh), 1333, 2400);
    var esc = Math.min(lw / W, lh / 1000);
    var ox = (lw - W * esc) / 2, oy = (lh - 1000 * esc) / 2;
    G = { W: W, esc: esc, ox: ox, oy: oy, girar: girar, vw: vw, ex: r.left, ey: r.top };
    palco.style.width = W + 'px';
    palco.style.transform = girar
      ? 'translate(' + (r.left + vw - oy) + 'px,' + (r.top + ox) + 'px) rotate(90deg) scale(' + esc + ')'
      : 'translate(' + (r.left + ox) + 'px,' + (r.top + oy) + 'px) scale(' + esc + ')';
    arrumar();
    ajustarTitulo();
  }

  // ------------------------------------------------------------ estado
  var estado = 'inicio';      // inicio | nasceu | contagem | jogando | trocando | pronto | conferindo | fim
  var rodada = 0;             // muda a cada jogo: cancela o que estiver agendado
  var fila = [];              // UFs pedidas, em ordem
  var respostas = [];         // onde a pessoa pôs cada nome (null = acabou o tempo)
  var vez = 0;                // índice da pergunta da vez
  var acertos = 0;            // só é contado na conferência, no fim
  var sel = null;             // UF tocada (ainda não confirmada)
  var nasceuUF = null;
  var ganhou = false;          // levou o prêmio de acertar todos
  var ganho = 0;              // quanto levou (todos, errou 1 ou errou 2; 0 = nada)
  var errosVistos = 0;        // erros já mostrados na conferência (apagam as faixas da escada)
  var mapa = { x: 0, y: 0, s: 1, z: 1, svg: null, paths: {}, siglas: {}, pontos: {} };

  function regiaoSlug(r) { return { 'Norte': 'norte', 'Nordeste': 'nordeste', 'Centro-Oeste': 'co', 'Sudeste': 'sudeste', 'Sul': 'sul' }[r] || 'co'; }
  function tamSigla(u) { return u.area > 15000 ? 34 : u.area > 6000 ? 28 : u.area > 2000 ? 21 : 15; }

  // O mapa: um <path> por UF e, por cima, as siglas (só aparecem no mapa final).
  function svgMapa(comSiglas) {
    var h = '<svg viewBox="0 0 ' + J.w + ' ' + J.h + '" aria-hidden="true"><g class="ufs">';
    J.ufs.forEach(function (u) {
      h += '<path class="uf r-' + regiaoSlug(u.regiao) + '" data-uf="' + u.uf + '" d="' + u.d + '"/>';
    });
    h += '</g>';
    if (comSiglas) {
      h += '<g class="siglas">';
      J.ufs.forEach(function (u) {
        h += '<text data-uf="' + u.uf + '" x="' + u.lx + '" y="' + u.ly + '" font-size="' + tamSigla(u) + '">' + u.uf + '</text>';
      });
      h += '</g>';
    }
    return h + '</svg>';
  }

  function montarMapa() {
    var caixa = $('mapa');
    caixa.innerHTML = svgMapa(true);
    mapa.svg = caixa.firstChild;
    mapa.paths = {}; mapa.siglas = {};
    var ps = caixa.querySelectorAll('path[data-uf]'), ts = caixa.querySelectorAll('text[data-uf]');
    for (var i = 0; i < ps.length; i++) mapa.paths[ps[i].getAttribute('data-uf')] = ps[i];
    for (i = 0; i < ts.length; i++) mapa.siglas[ts[i].getAttribute('data-uf')] = ts[i];
    moverSiglas();
  }

  // Calcula onde ficam o painel e o mapa (o mapa ocupa o que sobra à direita). O Brasil fica o
  // maior possível: sempre que a largura deixa (celular deitado ou em pé, notebook), vai de cima a
  // baixo da tela, com o contorno encostando nas bordas. A conta usa a caixa do Brasil dentro do
  // desenho (J.caixa), sem a margem em volta.
  // O "+" aumenta a partir daí (cfg.mapa, até 120%): em cima e embaixo as pontas ficam cortadas; para
  // os lados o mapa nunca passa do espaço dele (nem para baixo do painel, nem para fora da tela).
  var FOLGA_MAPA = 3;         // só para não cortar a linha do contorno
  // Com o mapa mais alto que a tela, o meio do corte fica um pouco acima do meio do Brasil (500):
  // cortando no meio, Roraima (lá em cima) perderia bem mais do que o Rio Grande do Sul (embaixo).
  var MEIO_CORTE = 487;
  var zoomMax = 1;            // quanto o mapa ainda pode crescer nesta tela (1 = nada)
  function arrumar() {
    if (!G.W) return;
    var W = G.W, cx = J.caixa;
    var pw = Math.max(470, Math.round(W * 0.34));
    palco.style.setProperty('--pw', pw + 'px');
    var x0 = MARGEM + pw + 40, livre = W - x0 - 14;
    var bw = cx.x1 - cx.x0, bh = cx.y1 - cx.y0;
    var cabe = Math.min(livre / bw, (1000 - 2 * FOLGA_MAPA) / bh);
    zoomMax = limita(livre / (bw * cabe), 1, ZOOMS[ZOOMS.length - 1] / 100);
    var z = Math.min(cfg.mapa / 100, zoomMax), s = cabe * z;
    var mw = J.w * s, mh = J.h * s;
    mapa.s = s;
    mapa.z = z;
    mapa.x = x0 + (livre - bw * s) / 2 - cx.x0 * s;
    // faixa do desenho que aparece na tela (de cima a baixo): o Brasil inteiro, centrado, ou o corte
    var alto = 1000 / s;
    var topo = alto >= bh ? (cx.y0 + cx.y1 - alto) / 2 : limita(MEIO_CORTE - alto / 2, cx.y0, cx.y1 - alto);
    mapa.y = -topo * s;
    var el = $('mapa');
    el.style.left = mapa.x + 'px';
    el.style.top = mapa.y + 'px';
    el.style.width = mw + 'px';
    el.style.height = mh + 'px';
    // nomes do tamanho do mapa: em telas mais quadradas o mapa fica menor, e os nomes também; com o
    // mapa aumentado no "+", crescem junto
    $('nomes').style.setProperty('--k', (limita(cabe / 0.95, 0.72, 1.07) * z).toFixed(3));
    pontosVisiveis();
    pintarZoom();
    encaixar($('nome-uf'), pw - 70, 96, 30);
    encaixar($('placar'), pw - 20, 56, 30);
    encaixar($('confirmar'), pw - 64 - 22 - 40, 48, 22);
    caberEscada();
    arrumarRotulos();
  }

  // Ponto de cada estado (onde ficam o nome e, no mapa final, a sigla): o do desenho (lx, ly) ou,
  // com o mapa aumentado e esse ponto fora da tela (Roraima, Amapá, Rio Grande do Sul), o meio da
  // parte do estado que aparece.
  var BORDA_PONTO = 36;       // o ponto fica pelo menos a isso da borda de cima e da de baixo
  function pontosVisiveis() {
    var ya = (BORDA_PONTO - mapa.y) / mapa.s, yb = (1000 - BORDA_PONTO - mapa.y) / mapa.s;
    mapa.pontos = {};
    J.ufs.forEach(function (u) {
      var p = { x: u.lx, y: u.ly };
      if (u.ly < ya || u.ly > yb) p = meioVisivel(u, ya, yb) || { x: u.lx, y: limita(u.ly, ya, yb) };
      mapa.pontos[u.uf] = p;
    });
    moverSiglas();
  }
  function moverSiglas() {
    J.ufs.forEach(function (u) {
      var t = mapa.siglas[u.uf], p = mapa.pontos[u.uf];
      if (t && p) { t.setAttribute('x', p.x.toFixed(1)); t.setAttribute('y', p.y.toFixed(1)); }
    });
  }
  // Dentro da faixa que aparece (de ya a yb, na régua do desenho): o ponto do estado mais longe das
  // bordas dele e das bordas da tela.
  function meioVisivel(u, ya, yb) {
    var c = u.cx, t0 = Math.max(c.y0, ya), t1 = Math.min(c.y1, yb), N = 30, melhor = null, nota = 0;
    if (t1 <= t0) return null;
    for (var i = 0; i <= N; i++) {
      for (var j = 0; j <= N; j++) {
        var x = c.x0 + (c.x1 - c.x0) * i / N, y = t0 + (t1 - t0) * j / N;
        if (!dentro(u, x, y)) continue;
        var d = Math.min(y - ya, yb - y, distBorda(u, x, y));
        if (d > nota) { nota = d; melhor = { x: x, y: y }; }
      }
    }
    return melhor;
  }
  function dentro(u, x, y) {
    var c = false;
    u.aneis.forEach(function (a) {
      for (var i = 0, j = a.length - 2; i + 1 < a.length; j = i, i += 2) {
        var xi = a[i], yi = a[i + 1], xj = a[j], yj = a[j + 1];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      }
    });
    return c;
  }
  function distBorda(u, x, y) {
    var m = Infinity;
    u.aneis.forEach(function (a) {
      for (var i = 0, j = a.length - 2; i + 1 < a.length; j = i, i += 2) {
        var ax = a[j], ay = a[j + 1], dx = a[i] - ax, dy = a[i + 1] - ay, q = dx * dx + dy * dy;
        var t = q ? limita(((x - ax) * dx + (y - ay) * dy) / q, 0, 1) : 0;
        var ex = ax + t * dx - x, ey = ay + t * dy - y;
        m = Math.min(m, ex * ex + ey * ey);
      }
    });
    return Math.sqrt(m);
  }

  // ------------------------------------------------------------ tamanho do mapa ("+" e "−")
  // Fica salvo no aparelho. Só existe na tela do jogo (na abertura o mapa é só enfeite).
  function pintarZoom() {
    var z = Math.min(cfg.mapa / 100, zoomMax);
    $('zoom-menos').classList.toggle('fim', z <= 1.001);
    $('zoom-mais').classList.toggle('fim', z >= zoomMax - 0.001);
  }
  var avisoZoom = 0;
  function avisarZoom(texto) {
    var el = $('zoom-aviso');
    el.textContent = texto;
    el.classList.remove('some');
    clearTimeout(avisoZoom);
    avisoZoom = setTimeout(function () { el.classList.add('some'); }, 1300);
  }
  function mudarZoom(mais) {
    if (estado === 'inicio' || estado === 'nasceu') return;
    var agora = Math.round(Math.min(cfg.mapa / 100, zoomMax) * 100), teto = Math.round(zoomMax * 100);
    if (mais && agora >= teto) {
      avisarZoom(teto >= ZOOMS[ZOOMS.length - 1] ? 'Máximo: ' + teto + '%' : 'Maior não cabe nesta tela');
      som.trava();
      return;
    }
    var novo = passoEm(ZOOMS, agora, mais);
    if (novo === agora) { avisarZoom('Mapa ' + agora + '%'); return; }
    cfg.mapa = novo;
    salvar();
    // tudo muda junto: o mapa e os nomes (sem os nomes escorregando até o lugar novo)
    rotulos.forEach(function (r) { r.el.classList.add('sem'); });
    arrumar();
    avisarZoom('Mapa ' + Math.round(mapa.z * 100) + '%');
    som.pega();
  }

  // ------------------------------------------------------------ nomes no mapa
  // O nome de cada pergunta fica no estado onde a pessoa tocou, certo ou errado: o jogo não
  // diz nada até a conferência, no fim. Se o nome não couber em cima do estado (estados
  // pequenos e vizinhos), vai para o lugar livre mais perto, com uma linha até o estado.
  var rotulos = [];           // { i: pergunta, uf: estado onde está, el, pend: ainda não confirmado }
  var pendente = null;        // o nome da vez, no estado tocado, antes do "É esse!"

  function novoRotulo(i, uf, classe) {
    var el = cria('div', 'rotulo sem' + (classe ? ' ' + classe : ''), '<b>' + POR_UF[fila[i]].nome + '<i class="mk">' + IC_OK + IC_NO + '</i></b>');
    $('nomes').appendChild(el);
    var r = { i: i, uf: uf, el: el, pend: false };
    rotulos.push(r);
    return r;
  }
  function tirarRotulo(r) {
    r.el.remove();
    rotulos = rotulos.filter(function (x) { return x !== r; });
  }
  // nome já confirmado em cima deste estado
  function rotuloEm(uf) {
    for (var k = 0; k < rotulos.length; k++) if (rotulos[k].uf === uf && !rotulos[k].pend) return rotulos[k];
    return null;
  }
  function rotuloDa(i) {
    for (var k = 0; k < rotulos.length; k++) if (rotulos[k].i === i) return rotulos[k];
    return null;
  }
  function ancora(uf) {
    var p = mapa.pontos[uf] || { x: POR_UF[uf].lx, y: POR_UF[uf].ly };
    return { x: mapa.x + p.x * mapa.s, y: mapa.y + p.y * mapa.s };
  }

  // Linha do ponto do estado até a borda mais perto do nome (null: o nome está em cima do ponto).
  function segmento(a, box) {
    if (a.x >= box.l + 4 && a.x <= box.r - 4 && a.y >= box.t + 4 && a.y <= box.b - 4) return null;
    return { x1: a.x, y1: a.y, x2: limita(a.x, box.l, box.r), y2: limita(a.y, box.t, box.b) };
  }
  function pontosDe(sg) {
    var v = [];
    for (var q = 1; q < 12; q++) v.push({ x: sg.x1 + (sg.x2 - sg.x1) * q / 12, y: sg.y1 + (sg.y2 - sg.y1) * q / 12 });
    return v;
  }
  function cobre(box, pt, m) { return pt.x > box.l - m && pt.x < box.r + m && pt.y > box.t - m && pt.y < box.b + m; }

  function arrumarRotulos() {
    if (!G.W) return;
    var pw = parseFloat(palco.style.getPropertyValue('--pw')) || 560;
    var minX = MARGEM + pw + 14, maxX = G.W - 10, minY = 8, maxY = 992, folga = 8;
    var final = $('mapa').classList.contains('final');
    // Durante o jogo, na ordem em que foram postos (o da vez por último): um nome novo não mexe
    // nos outros. No mapa final, dos estados maiores para os menores: os grandes ficam com o nome
    // em cima e os pequenos procuram lugar em volta.
    var ordem = rotulos.slice().sort(final
      ? function (a, b) { return POR_UF[b.uf].area - POR_UF[a.uf].area; }
      : function (a, b) { return (a.pend ? 1 : 0) - (b.pend ? 1 : 0) || a.i - b.i; });
    var ancoras = ordem.map(function (r) { return ancora(r.uf); });
    // no mapa final, os nomes também desviam das siglas dos outros estados
    var siglas = [];
    if (final) J.ufs.forEach(function (u) { if (!rotulos.some(function (r) { return r.uf === u.uf; })) siglas.push(ancora(u.uf)); });
    var postos = [], segs = [], linhas = '';
    // os nomes também desviam dos botões "+" e "−" do mapa (no canto de baixo, à direita)
    var zb = $('zoom');
    if (zb.offsetWidth) postos.push({ l: zb.offsetLeft - 12, t: zb.offsetTop - 12, r: zb.offsetLeft + zb.offsetWidth + 12, b: zb.offsetTop + zb.offsetHeight + 12 });
    ordem.forEach(function (r, k) {
      var a = ancoras[k], w = r.el.firstChild.offsetWidth, h = r.el.firstChild.offsetHeight;
      var sx = (w + folga) / 2, sy = (h + folga) / 2, cands = [], gx, gy;
      for (gx = -6; gx <= 6; gx++) for (gy = -6; gy <= 6; gy++) cands.push([gx * sx, gy * sy, Math.sqrt(gx * sx * gx * sx + gy * sy * gy * sy * 1.3)]);
      cands.sort(function (p, q) { return p[2] - q[2]; });
      var esc = null;
      // primeiro com todas as regras; se não couber, vai afrouxando
      for (var rigor = 2; rigor >= 0 && !esc; rigor--) {
        for (var c = 0; c < cands.length && !esc; c++) {
          var cx = a.x + cands[c][0], cy = a.y + cands[c][1];
          var box = { l: cx - w / 2, t: cy - h / 2, r: cx + w / 2, b: cy + h / 2 };
          if (box.l < minX || box.r > maxX || box.t < minY || box.b > maxY) continue;
          if (!postos.every(function (o) { return box.r + folga <= o.l || o.r + folga <= box.l || box.b + folga <= o.t || o.b + folga <= box.t; })) continue;
          // não cobre o ponto de outro nome: cada linha tem que apontar para o estado dela
          if (rigor >= 1 && !ancoras.every(function (o, j) { return j === k || !cobre(box, o, 8); })) continue;
          if (rigor >= 2) {
            if (siglas.some(function (o) { return cobre(box, o, 6); })) continue;
            // a linha deste nome não passa por baixo de outro nome, e este nome não tapa linhas
            var sg = segmento(a, box);
            if (sg && postos.some(function (o) { return pontosDe(sg).some(function (pt) { return cobre(o, pt, -2); }); })) continue;
            if (segs.some(function (o) { return pontosDe(o).some(function (pt) { return cobre(box, pt, 2); }); })) continue;
          }
          esc = { x: cx, y: cy, box: box };
        }
      }
      if (!esc) esc = { x: a.x, y: a.y, box: { l: a.x - w / 2, t: a.y - h / 2, r: a.x + w / 2, b: a.y + h / 2 } };
      postos.push(esc.box);
      r.el.style.setProperty('--x', esc.x + 'px');
      r.el.style.setProperty('--y', esc.y + 'px');
      var linha = segmento(a, esc.box);
      if (linha) {
        segs.push(linha);
        linhas += '<line x1="' + linha.x1.toFixed(1) + '" y1="' + linha.y1.toFixed(1) + '" x2="' + linha.x2.toFixed(1) + '" y2="' + linha.y2.toFixed(1) + '"/>' +
          '<circle cx="' + a.x.toFixed(1) + '" cy="' + a.y.toFixed(1) + '" r="7"/>';
      }
    });
    var svg = $('linhas');
    svg.setAttribute('viewBox', '0 0 ' + G.W + ' 1000');
    svg.setAttribute('width', G.W);
    svg.setAttribute('height', 1000);
    svg.innerHTML = linhas;
    // um nome novo aparece direto no lugar; depois disso, mudar de lugar é animado
    requestAnimationFrame(function () { rotulos.forEach(function (r) { r.el.classList.remove('sem'); }); });
  }
  function limparRotulos() {
    rotulos.forEach(function (r) { r.el.remove(); });
    rotulos = [];
    pendente = null;
    $('linhas').innerHTML = '';
  }

  // ------------------------------------------------------------ sorteio dos estados
  function lerRecentes() {
    try { return JSON.parse(sessionStorage.getItem('jogo-estados-recentes') || '[]') || []; } catch (e) { return []; }
  }
  function salvarRecentes(v) { try { sessionStorage.setItem('jogo-estados-recentes', JSON.stringify(v)); } catch (e) {} }

  // Monta a fila da rodada: estados sorteados (a mistura de fáceis, médios e difíceis vem do
  // nível), em ordem sorteada. Evita repetir os da pessoa anterior. Se nos ajustes houver um
  // primeiro fixo ou "onde nasceu" no último, eles ficam nas pontas.
  function montarFila() {
    var n = cfg.qtd, f = [], usados = {}, t, i;
    if (nasceuUF) usados[nasceuUF] = true;
    if (cfg.primeiro && !usados[cfg.primeiro] && n > (nasceuUF ? 1 : 0)) { f.push(cfg.primeiro); usados[cfg.primeiro] = true; }
    var resto = Math.max(0, n - f.length - (nasceuUF ? 1 : 0));
    var mix = nivelAtual().mistura;
    var conta = mix.map(function (m) { return Math.floor(m * resto); });
    var falta = resto - conta[0] - conta[1] - conta[2];
    var ordem = [0, 1, 2].sort(function (a, b) { return (mix[b] * resto - conta[b]) - (mix[a] * resto - conta[a]); });
    for (i = 0; falta > 0 && i < 30; i++) {
      var k = ordem[i % 3];
      if (mix[k] > 0) { conta[k]++; falta--; }
    }
    var recentes = lerRecentes(), nomes = ['facil', 'medio', 'dificil'], escolhidos = [], sobra = 0;
    for (t = 0; t < 3; t++) {
      var pool = J.faixas[nomes[t]].filter(function (uf) { return !usados[uf]; });
      var lista = embaralha(pool.filter(function (uf) { return recentes.indexOf(uf) < 0; }))
        .concat(embaralha(pool.filter(function (uf) { return recentes.indexOf(uf) >= 0; })));
      var quer = conta[t] + sobra, pega = lista.slice(0, quer);
      sobra = quer - pega.length;
      pega.forEach(function (uf) { usados[uf] = true; });
      escolhidos = escolhidos.concat(pega);
    }
    if (sobra > 0) {
      escolhidos = escolhidos.concat(embaralha(TODAS.filter(function (uf) { return !usados[uf]; })).slice(0, sobra));
    }
    f = f.concat(embaralha(escolhidos));
    if (nasceuUF) f.push(nasceuUF);
    fila = f.slice(0, n);
    salvarRecentes(fila);
  }

  // ------------------------------------------------------------ placar e botões
  function rotuloConfirmar(texto) {
    var bt = $('confirmar');
    bt.innerHTML = '<span>' + texto + '</span>';
    encaixar(bt, (parseFloat(palco.style.getPropertyValue('--pw')) || 560) - 64 - 22 - 40, 48, 22);
  }

  function prepararPlacar() {
    var e = escada();
    degrau = limita(degrau, 0, e.length - 1);
    valendo = e[degrau];
    var texto = reais(valendo), n = texto.length;
    var valor = $('premio').querySelector('b');
    valor.textContent = texto;
    valor.style.fontSize = (n <= 6 ? 46 : n === 7 ? 42 : n === 8 ? 38 : n === 9 ? 33 : 28) + 'px';
    $('ini-premio').textContent = texto;
    $('ini-qtd').textContent = cfg.qtd;
    pintarEscadas();
    pintarRegras();
    $('relogio').hidden = true;
    ajustarTitulo();
  }

  // ------------------------------------------------------------ escada do prêmio
  // Faixas da rodada, da menor para a maior: com 10 estados, 8 acertos = R$ 100, 9 = R$ 200 e
  // os 10 = R$ 1.000 (o que estiver valendo). Faixa com valor 0 não entra.
  function faixas() {
    var n = cfg.qtd, f = [];
    if (cfg.errou2 > 0 && n > 2) f.push({ a: n - 2, v: cfg.errou2 });
    if (cfg.errou1 > 0 && n > 1) f.push({ a: n - 1, v: cfg.errou1 });
    f.push({ a: n, v: valendo, topo: true });
    return f;
  }
  function premioPara(a) {
    var v = 0;
    faixas().forEach(function (f) { if (a >= f.a) v = f.v; });
    return v;
  }
  function rotAcertos(a) { return a + (a === 1 ? ' acerto' : ' acertos'); }
  // A mesma escada na abertura (no lugar do "Errou um, perdeu") e no painel, embaixo das bolinhas.
  function pintarEscadas() {
    var fs = faixas(), varias = fs.length > 1;
    var h = fs.map(function (f) {
      return '<div class="degrau' + (f.topo ? ' topo' : '') + '" data-a="' + f.a + '"><span>' + rotAcertos(f.a) + '</span><b>' + reais(f.v) + '</b></div>';
    }).join('');
    $('escada').innerHTML = h;
    $('ini-escada').innerHTML = h;
    $('escada').hidden = !varias;
    $('ini-escada').hidden = !varias;
    $('regra-erro').hidden = varias;
    caberEscada();
  }
  function caberEscada() {
    caber($('escada'), (parseFloat(palco.style.getPropertyValue('--pw')) || 560) - 6, 34, 18);
  }
  // Na conferência: a faixa a que a pessoa já chegou acende (só a maior fica escura; as de baixo
  // ficam verdes) e a que os erros já não deixam alcançar apaga.
  function marcarEscada() {
    var n = fila.length || cfg.qtd, ds = $('escada').children, maior = -1, i;
    for (i = 0; i < ds.length; i++) if (acertos >= +ds[i].getAttribute('data-a')) maior = i;
    for (i = 0; i < ds.length; i++) {
      ds[i].classList.toggle('on', i === maior);
      ds[i].classList.toggle('passou', i < maior);
      ds[i].classList.toggle('apagado', +ds[i].getAttribute('data-a') > n - errosVistos);
    }
  }

  function placar(texto) {
    $('placar').firstChild.textContent = texto;
    encaixar($('placar'), (parseFloat(palco.style.getPropertyValue('--pw')) || 560) - 20, 56, 30);
  }
  // Bolinhas: durante o jogo só mostram quantos nomes já foram postos (nada de certo ou errado).
  function pintarBolinhas() {
    var n = fila.length, bs = $('bolinhas');
    if (bs.children.length !== n) {
      var h = '';
      for (var i = 0; i < n; i++) h += '<i></i>';
      bs.innerHTML = h;
    }
    for (var j = 0; j < n; j++) {
      bs.children[j].className = j < vez ? (respostas[j] ? 'feito' : 'pulou') : (j === vez && estado === 'jogando') ? 'vez' : '';
    }
  }
  // Cartão da esquerda: a pergunta da vez, a conferência e o resumo do fim.
  function mostrarCartao(rot, nome, classe) {
    var card = $('pergunta');
    card.className = 'pergunta' + (classe ? ' ' + classe : '');
    card.querySelector('.rot-p').textContent = rot;
    $('nome-uf').innerHTML = '<span>' + nome + '</span>';
    encaixar($('nome-uf'), (parseFloat(palco.style.getPropertyValue('--pw')) || 560) - 70, 96, 30);
  }
  function pulsarCartao() {
    var card = $('pergunta');
    card.classList.remove('nova');
    void card.offsetWidth;
    card.classList.add('nova');
  }

  // Tela inicial: só o essencial, grande, para ler no vídeo.
  function pintarRegras() {
    var rt = $('regra-tempo');
    rt.hidden = !cfg.tempo;
    rt.lastChild.textContent = 'Só ' + textoTempo(cfg.tempo || 120);
  }
  function caber(el, largura, maior, menor) {
    if (!el || el.hidden) return;
    var f = maior;
    el.style.fontSize = f + 'px';
    while (f > menor && el.offsetWidth > largura) { f -= 1; el.style.fontSize = f + 'px'; }
  }
  function alturaDe(caixa) {
    var a = caixa.firstElementChild, b = caixa.lastElementChild;
    return b.offsetTop + b.offsetHeight - a.offsetTop;
  }
  function ajustarTitulo() {
    var t = $('titulo');
    if (!t || !G.W) return;
    // o mapa da direita: 70% do tamanho, sem sair da tela; em tela bem larga (celular), maior,
    // quase de cima a baixo, sem apertar o título. A coluna de texto vai até pouco antes dele.
    var ms = Math.max(Math.min(0.7, (G.W * 0.44 - 50) / J.w), Math.min(0.9, (G.W - 1150) / J.w)), mw = J.w * ms;
    var mx = Math.min(G.W * 0.80, G.W - 30 - mw / 2);
    var arte = $('ini-arte');
    arte.style.setProperty('--ms', ms);
    arte.style.setProperty('--mx', mx + 'px');
    var largura = Math.min(G.W * 0.62 - 60, mx - mw / 2 - 76 - 40), f = 156;
    var reg = $('regras');
    reg.classList.remove('empilha');
    caber(reg, largura, 40, 34);
    if (reg.offsetWidth > largura) { reg.classList.add('empilha'); caber(reg, largura, 40, 16); }
    t.style.fontSize = f + 'px';
    while (f > 56 && (t.offsetWidth > largura || alturaDe(t.parentNode) > 930)) {
      f -= 4;
      t.style.fontSize = f + 'px';
    }
  }

  function montarInicio() {
    $('ini-arte').innerHTML = '<div class="ini-mapa">' + svgMapa(false) + '<div class="ini-duvida">?</div></div>';
  }

  // ------------------------------------------------------------ cronômetro (o tempo da pessoa)
  // Um tempo só para a pessoa pôr todos os nomes (2 minutos, no padrão). Corre do "Valendo!"
  // até o último "É esse!"; acabou antes disso, o que faltou conta como erro.
  var rel = { resta: 0, antes: 0, anda: false, ativo: false, seg: -1 };

  function mostrarRelogio() {
    var el = $('relogio');
    if (!cfg.tempo) { el.hidden = true; return; }
    var s = Math.max(0, Math.ceil(rel.resta)), longo = s >= 60;
    el.hidden = false;
    el.className = 'relogio' + (longo ? ' longo' : '') + (s <= 10 && rel.ativo ? ' aperto' : '') + (s === 0 ? ' zerado' : '');
    el.querySelector('b').textContent = longo ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : s;
    el.querySelector('span').textContent = longo ? 'min' : 'seg';
  }
  function ligarRelogio(sim) {
    rel.anda = !!sim && rel.ativo && rel.resta > 0 && (estado === 'jogando' || estado === 'trocando') &&
      doc.visibilityState !== 'hidden';
    rel.antes = performance.now();
  }
  function pararRelogio() {
    rel.anda = false;
    rel.ativo = false;
    mostrarRelogio();
  }
  setInterval(function () {
    if (!rel.anda) return;
    var agora = performance.now();
    rel.resta -= (agora - rel.antes) / 1000;
    rel.antes = agora;
    var s = Math.max(0, Math.ceil(rel.resta));
    if (s !== rel.seg) {
      rel.seg = s;
      mostrarRelogio();
      if (s <= 10 && s > 0) som.tic(s <= 3);
    }
    if (rel.resta <= 0) {
      pararRelogio();
      som.alarme();
      tempoEsgotado();
    }
  }, 100);

  // ------------------------------------------------------------ começar
  function comecar() {
    if (estado !== 'inicio') return;
    som.acorda();
    manterAcesa();
    if (cfg.nasceu && cfg.qtd > 1) {
      estado = 'nasceu';
      $('nasceu').hidden = false;
      return;
    }
    iniciar(null);
  }

  function iniciar(uf) {
    nasceuUF = uf;
    $('nasceu').hidden = true;
    montarFila();
    respostas = [];
    acertos = 0;
    vez = 0;
    var r = ++rodada;
    estado = 'contagem';
    $('inicio').classList.add('saiu');
    palco.classList.remove('inicio');
    // atrás da contagem: o relógio cheio e a pergunta ainda escondida
    rel.resta = cfg.tempo;
    rel.seg = -1;
    rel.ativo = false;
    mostrarRelogio();
    mostrarCartao('Ache no mapa', '?');
    placar('Estado 1 de ' + fila.length);
    pintarBolinhas();
    espera(450)
      .then(function () { return cfg.tempo > 0 && r === rodada ? contagem(r) : null; })
      .then(function () {
        if (r !== rodada) return;
        rel.ativo = cfg.tempo > 0;
        perguntar(0);
        ligarRelogio(true);
        mostrarRelogio();
      });
  }

  // 3, 2, 1, Valendo! (só quando tem tempo: o relógio começa a correr junto com a primeira pergunta)
  async function contagem(r) {
    var c = $('contagem');
    var passos = ['3', '2', '1', 'Valendo!'];
    c.hidden = false;
    for (var i = 0; i < passos.length; i++) {
      if (r !== rodada) break;
      c.innerHTML = '<b' + (i === 3 ? ' class="txt"' : '') + '>' + passos[i] + '</b>';
      som.bip(i === 3);
      await espera(i === 3 ? 650 : 720);
    }
    c.hidden = true;
  }

  function perguntar(i) {
    vez = i;
    sel = null;
    estado = 'jogando';
    mostrarCartao('Ache no mapa', POR_UF[fila[i]].nome);
    $('ultimo').hidden = !(nasceuUF && i === fila.length - 1);
    pulsarCartao();
    var bt = $('confirmar');
    bt.disabled = true;
    bt.className = 'bt bt-verde';
    rotuloConfirmar('Toque no mapa');
    placar('Estado ' + (i + 1) + ' de ' + fila.length);
    pintarBolinhas();
    som.bip(false);
  }

  // ------------------------------------------------------------ tocar no mapa e confirmar
  // Toque fora de qualquer estado (no mar, ou bem na linha da fronteira): vale o estado
  // cujo centro estiver bem perto do dedo.
  function maisPerto(e) {
    var m = mapa.svg && mapa.svg.getScreenCTM ? mapa.svg.getScreenCTM() : null;
    if (!m) return null;
    var pt = mapa.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    var p = pt.matrixTransform(m.inverse());
    var melhor = null, menor = 40 * 40;
    J.ufs.forEach(function (u) {
      var q = mapa.pontos[u.uf] || { x: u.lx, y: u.ly };
      var dx = q.x - p.x, dy = q.y - p.y, d = dx * dx + dy * dy;
      if (d < menor) { menor = d; melhor = u.uf; }
    });
    return melhor;
  }

  $('mapa').addEventListener('click', function (e) {
    som.acorda();
    if (estado !== 'jogando') return;
    var alvo = e.target && e.target.closest ? e.target.closest('path[data-uf]') : null;
    var uf = alvo ? alvo.getAttribute('data-uf') : maisPerto(e);
    if (!uf) return;
    // o DF é minúsculo e fica dentro de Goiás: tocar nele vale como Goiás, a não ser que o DF seja a pergunta
    if (uf === 'DF' && fila[vez] !== 'DF') uf = 'GO';
    var dono = rotuloEm(uf);
    if (dono) {
      // um nome por estado: esse já recebeu outro nome
      dono.el.classList.remove('treme');
      void dono.el.offsetWidth;
      dono.el.classList.add('treme');
      som.trava();
      vibra(30);
      avisarBotao('Esse já tem nome');
      return;
    }
    selecionar(uf);
  });

  var aviso = 0;
  function avisarBotao(texto) {
    var r = rodada;
    rotuloConfirmar(texto);
    clearTimeout(aviso);
    aviso = setTimeout(function () {
      if (r === rodada && estado === 'jogando') rotuloConfirmar(sel ? 'É esse!' : 'Toque no mapa');
    }, 1400);
  }

  function selecionar(uf) {
    if (sel) mapa.paths[sel].classList.remove('sel');
    sel = uf;
    var p = mapa.paths[uf];
    p.classList.add('sel');
    p.parentNode.appendChild(p);       // por cima dos vizinhos: o contorno grosso aparece inteiro
    // o nome da vez aparece no estado tocado (tracejado até o "É esse!")
    if (!pendente) { pendente = novoRotulo(vez, uf, 'pendente'); pendente.pend = true; }
    else pendente.uf = uf;
    arrumarRotulos();
    som.pega();
    vibra(8);
    clearTimeout(aviso);
    var bt = $('confirmar');
    bt.disabled = false;
    bt.classList.add('chama');
    rotuloConfirmar('É esse!');
  }

  // "É esse!": o nome fica naquele estado, sem dizer se está certo.
  function responder() {
    if (estado !== 'jogando' || !sel || !pendente) return;
    var uf = sel, r = rodada;
    // o último nome no mapa para o relógio na hora (o tempo que sobrou fica na tela)
    if (vez + 1 >= fila.length) pararRelogio();
    respostas[vez] = uf;
    var p = mapa.paths[uf];
    p.classList.remove('sel');
    p.classList.add('marcado');
    pendente.el.classList.remove('pendente');
    pendente.pend = false;
    pendente = null;
    sel = null;
    estado = 'trocando';
    var bt = $('confirmar');
    bt.disabled = true;
    bt.classList.remove('chama');
    clearTimeout(aviso);
    som.encaixe();
    vibra(12);
    arrumarRotulos();
    setTimeout(function () {
      if (r !== rodada) return;
      if (vez + 1 < fila.length) perguntar(vez + 1); else tudoNoMapa();
    }, 500);
  }

  // Acabou o tempo antes do último nome: o que faltou fica sem resposta (conta como erro) e a
  // conferência começa sozinha.
  function tempoEsgotado() {
    if (estado !== 'jogando' && estado !== 'trocando') return;
    if (sel) { mapa.paths[sel].classList.remove('sel'); sel = null; }
    if (pendente) { tirarRotulo(pendente); pendente = null; arrumarRotulos(); }
    for (var i = 0; i < fila.length; i++) if (!respostas[i]) respostas[i] = null;
    vez = fila.length;
    $('ultimo').hidden = true;
    pintarBolinhas();
    conferir(true);
  }

  // Todos os nomes no mapa: falta só conferir.
  function tudoNoMapa() {
    estado = 'pronto';
    vez = fila.length;
    pararRelogio();
    $('ultimo').hidden = true;
    mostrarCartao('Todos no mapa', 'Vamos conferir?');
    pulsarCartao();
    placar(respostas.filter(Boolean).length + ' de ' + fila.length + ' no mapa');
    pintarBolinhas();
    var bt = $('confirmar');
    bt.disabled = false;
    bt.className = 'bt bt-verde chama';
    rotuloConfirmar('Conferir');
    som.pronto();
  }

  // ------------------------------------------------------------ conferir
  // Um por um, na ordem em que foram postos; os errados ficam para o fim (suspense) e, se o tempo
  // acabou, os que faltaram vêm todos juntos por último.
  function conferir(porTempo) {
    if (estado !== 'pronto' && !porTempo) return;
    estado = 'conferindo';
    var r = ++rodada, n = fila.length, certos = [], errados = [], faltou = [], i;
    for (i = 0; i < n; i++) (respostas[i] === fila[i] ? certos : respostas[i] ? errados : faltou).push(i);
    acertos = 0;
    errosVistos = 0;
    marcarEscada();
    palco.classList.add('travado');
    var bt = $('confirmar');
    bt.disabled = true;
    bt.classList.remove('chama');
    rotuloConfirmar(porTempo ? 'Tempo esgotado!' : 'Conferindo...');
    mostrarCartao(porTempo ? 'Acabou o tempo' : 'Conferindo', porTempo ? 'Conferindo...' : '...', porTempo ? 'no' : '');
    pulsarCartao();
    placar('0 acertos');
    som.rufo(porTempo ? 1.3 : 0.8);
    var t = porTempo ? 1600 : 950;
    certos.concat(errados).forEach(function (k) {
      setTimeout(function () { if (r === rodada) revelar(k); }, t);
      t += respostas[k] === fila[k] ? (n > 10 ? 520 : 620) : 950;
    });
    if (faltou.length) {
      setTimeout(function () { if (r === rodada) revelarFaltou(faltou); }, t);
      t += 950;
    }
    setTimeout(function () { if (r === rodada) fim(acertos === n, porTempo); }, t + 500);
  }

  function revelar(i) {
    var certo = respostas[i] === fila[i], cls = certo ? 'ok' : 'no';
    if (certo) acertos++;
    var rt = rotuloDa(i);
    if (rt) {
      rt.el.classList.add(cls);
      var p = mapa.paths[rt.uf];
      p.classList.remove('marcado');
      p.classList.add(cls);
    }
    mostrarCartao(certo ? 'Certo' : (rt ? 'Errado' : 'Sem resposta'), POR_UF[fila[i]].nome, cls);
    pulsarCartao();
    var b = $('bolinhas').children[i];
    if (b) b.className = cls;
    placar(rotAcertos(acertos));
    if (!certo) errosVistos++;
    marcarEscada();
    if (certo) {
      som.certo(acertos);
      vibra(15);
      // chegou numa faixa do prêmio
      if (!$('escada').hidden && $('escada').querySelector('[data-a="' + acertos + '"]')) setTimeout(som.moeda, 170);
    } else {
      som.errado();
      vibra([40, 40, 80]);
    }
  }
  // os que ficaram sem nome quando o tempo acabou: todos de uma vez
  function revelarFaltou(lista) {
    lista.forEach(function (i) { var b = $('bolinhas').children[i]; if (b) b.className = 'no'; });
    errosVistos += lista.length;
    marcarEscada();
    mostrarCartao('Não deu tempo', lista.length === 1 ? 'Faltou 1' : 'Faltaram ' + lista.length, 'no');
    pulsarCartao();
    som.errado();
    vibra([40, 40, 80]);
  }

  // ------------------------------------------------------------ resultado
  function passaAVez() { return !ganhou && escada().length > 1; }

  // Acertou todos: leva o que está valendo (e a escada de quem erra volta ao começo). Acertou
  // todos menos 1 ou 2: leva a faixa dele (R$ 200 ou R$ 100, no padrão). Menos que isso: nada.
  function fim(tudo, porTempo) {
    estado = 'fim';
    ganhou = tudo;
    ganho = premioPara(acertos);
    var e = escada();
    degrau = tudo ? 0 : Math.min(degrau + 1, e.length - 1);
    salvarDegrau();
    var n = fila.length, falta = n - acertos;
    var card = $('resultado').firstChild, titulo = $('res-titulo');
    card.className = 'cartao res ' + (ganho ? 'ganhou' : 'perdeu');
    $('res-acima').textContent = tudo ? 'Acertou os ' + n + '!'
      : ganho ? 'Acertou ' + acertos + ' de ' + n + '!'
      : porTempo ? 'Acabou o tempo!' : 'Não foi dessa vez!';
    titulo.innerHTML = ganho ? 'Ganhou <span class="tag">' + reais(ganho) + '</span>' : acertos + ' de ' + n;
    $('res-abaixo').textContent = tudo ? 'Todos os estados no lugar certo'
      : ganho ? (falta === 1 ? 'Faltou 1' : 'Faltaram ' + falta) + ' para os ' + reais(valendo)
      : (acertos === 1 ? 'estado certo' : 'estados certos');
    $('res-prox').hidden = !passaAVez();
    $('res-prox').lastChild.textContent = reais(e[degrau]);
    $('ver').textContent = tudo ? 'Ver o mapa' : 'Ver resposta';
    $('denovo').textContent = passaAVez() ? 'Próxima pessoa' : 'Jogar de novo';
    $('resultado').hidden = false;
    var f = ganho ? 112 : 92;
    titulo.style.fontSize = f + 'px';
    while (f > 48 && card.offsetWidth > G.W - 90) { f -= 6; titulo.style.fontSize = f + 'px'; }
    if (tudo) {
      som.vitoria();
      confete(150);
      vibra([60, 60, 60, 60, 200]);
    } else if (ganho) {
      som.quase();
      confete(60);
      vibra([60, 60, 120]);
    } else {
      som.derrota();
    }
  }

  // Depois do resultado: cada nome errado vai para o estado certo, e o resto do mapa ganha
  // as siglas e uma cor por região.
  function verMapa() {
    $('resultado').hidden = true;
    var n = fila.length, i;
    rotulos.forEach(function (rt) {
      if (respostas[rt.i] === fila[rt.i]) return;
      mapa.paths[rt.uf].classList.remove('no', 'marcado');
      rt.uf = fila[rt.i];
      rt.el.classList.remove('no');
      rt.el.classList.add('era');
    });
    // os que ficaram sem resposta (acabou o tempo) aparecem direto no lugar certo
    for (i = 0; i < n; i++) if (!respostas[i] && !rotuloDa(i)) novoRotulo(i, fila[i], 'era');
    rotulos.forEach(function (rt) {
      if (!rt.el.classList.contains('era')) return;
      var p = mapa.paths[rt.uf];
      p.classList.add('era');
      p.parentNode.appendChild(p);
    });
    $('mapa').classList.add('final');
    $('nomes').classList.add('final');
    J.ufs.forEach(function (u) { mapa.siglas[u.uf].classList.add(rotuloEm(u.uf) ? 'oculta' : 'on'); });
    var linhas = $('linhas');
    linhas.classList.add('esconde');
    arrumarRotulos();
    setTimeout(function () { linhas.classList.remove('esconde'); }, 650);
    mostrarCartao(ganho ? 'Ganhou' : 'Acertou', ganho ? reais(ganho) : acertos + ' de ' + n, ganho ? 'ok' : '');
    var bt = $('confirmar');
    bt.disabled = false;
    bt.className = 'bt bt-tinta';
    rotuloConfirmar(passaAVez() ? 'Próxima pessoa' : 'Jogar de novo');
  }

  function novoJogo() {
    rodada++;
    estado = 'inicio';
    rel.anda = false;
    rel.ativo = false;
    sel = null;
    acertos = 0;
    fila = [];
    respostas = [];
    vez = 0;
    nasceuUF = null;
    ganhou = false;
    ganho = 0;
    errosVistos = 0;
    ['resultado', 'pausa', 'nasceu', 'contagem'].forEach(function (id) { $(id).hidden = true; });
    $('confete').innerHTML = '';
    limparRotulos();
    palco.classList.remove('travado');
    $('mapa').classList.remove('final');
    $('nomes').classList.remove('final');
    montarMapa();
    $('bolinhas').innerHTML = '';
    mostrarCartao('Ache no mapa', '');
    var bt = $('confirmar');
    bt.className = 'bt bt-verde';
    bt.disabled = true;
    rotuloConfirmar('Toque no mapa');
    prepararPlacar();
    palco.classList.add('inicio');
    $('inicio').classList.remove('saiu');
  }

  function confete(qtd) {
    var caixa = $('confete');
    if (!caixa.animate) return;
    var cores = ['#12b56d', '#ff3b55', '#2f6df6', '#ffffff', '#ff7ac1', '#ffd84d'];
    for (var i = 0; i < qtd; i++) {
      var d = cria('i'), tam = 12 + Math.random() * 16;
      d.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + tam + 'px;height:' + (tam * (0.4 + Math.random() * 0.6)) +
        'px;background:' + cores[i % cores.length] + ';border-radius:' + (Math.random() < 0.3 ? '50%' : '3px');
      caixa.appendChild(d);
      var an = d.animate(
        [{ transform: 'translate(0,0) rotate(0deg)' },
         { transform: 'translate(' + (Math.random() * 300 - 150) + 'px,1100px) rotate(' + (Math.random() * 1400 - 700) + 'deg)' }],
        { duration: 1700 + Math.random() * 2300, delay: Math.random() * 1400, easing: 'cubic-bezier(.3,.3,.6,1)', fill: 'both' }
      );
      an.onfinish = (function (el) { return function () { el.remove(); }; })(d);
    }
  }

  // ------------------------------------------------------------ onde a pessoa nasceu
  (function () {
    var nomes = J.ufs.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
    $('ufs-nasc').innerHTML = nomes.map(function (u) {
      return '<button type="button" class="chip" data-uf="' + u.uf + '">' + u.nome + '</button>';
    }).join('');
  })();
  $('nasceu').addEventListener('click', function (e) {
    var c = e.target.closest ? e.target.closest('button') : null;
    if (!c || estado !== 'nasceu') return;
    if (c.id === 'nasc-voltar') { $('nasceu').hidden = true; estado = 'inicio'; return; }
    if (c.id === 'nasc-pular') { iniciar(null); return; }
    if (c.hasAttribute('data-uf')) iniciar(c.getAttribute('data-uf'));
  });

  // ------------------------------------------------------------ ajustes
  function pintarAjustes() {
    var e = escada(), n = cfg.qtd;
    $('rot-a0').textContent = rotAcertos(n);
    $('rot-a1').textContent = rotAcertos(n - 1);
    $('rot-a2').textContent = rotAcertos(n - 2);
    $('pr-valor').textContent = reais(cfg.premio);
    $('e1-valor').textContent = cfg.errou1 ? reais(cfg.errou1) : 'Nada';
    $('e2-valor').textContent = cfg.errou2 ? reais(cfg.errou2) : 'Nada';
    var nada = cfg.errou2 ? n - 3 : n - 2;
    $('quase-obs').textContent = !cfg.errou1 ? 'Errou um, perdeu: só ganha quem acerta todos.'
      : nada > 0 ? 'Com ' + nada + ' ou menos, não ganha nada.' : '';
    $('teto-valor').textContent = reais(cfg.teto);
    $('lin-teto').hidden = !(cfg.sobe > 0);
    $('lin-agora').hidden = e.length < 2;
    $('agora-obs').hidden = e.length < 2;
    $('sobe-obs').textContent = e.length > 1
      ? 'Se não acertar todos, a próxima pessoa joga valendo ' + reais(cfg.sobe) + ' a mais, até ' + reais(e[e.length - 1]) + '. Quem acerta todos volta para ' + reais(cfg.premio) + '.'
      : 'O prêmio é o mesmo para todo mundo.';
    $('agoras').innerHTML = e.map(function (v, i) {
      return '<button type="button" class="chip" data-degrau="' + i + '">' + milhar(v) + '</button>';
    }).join('');
    $('agora-obs').textContent = 'Valendo agora: ' + reais(e[degrau]) + (e.length > 1 ? '. Toque em outro valor para mudar.' : '.');
    var chips = $('ajustes').querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i], on = false;
      if (c.hasAttribute('data-qtd')) on = +c.getAttribute('data-qtd') === cfg.qtd;
      else if (c.hasAttribute('data-nivel')) on = c.getAttribute('data-nivel') === cfg.nivel;
      else if (c.hasAttribute('data-primeiro')) on = c.getAttribute('data-primeiro') === cfg.primeiro;
      else if (c.hasAttribute('data-nasceu')) on = (c.getAttribute('data-nasceu') === '1') === cfg.nasceu;
      else if (c.hasAttribute('data-tempo')) on = +c.getAttribute('data-tempo') === cfg.tempo;
      else if (c.hasAttribute('data-som')) on = (c.getAttribute('data-som') === '1') === cfg.som;
      else if (c.hasAttribute('data-sobe')) on = +c.getAttribute('data-sobe') === cfg.sobe;
      else if (c.hasAttribute('data-degrau')) on = +c.getAttribute('data-degrau') === degrau;
      if (on) c.classList.add('on'); else c.classList.remove('on');
    }
    $('nivel-obs').textContent = nivelAtual().obs;
    $('primeiro-obs').textContent = cfg.primeiro
      ? 'Todo mundo começa por ' + POR_UF[cfg.primeiro].nome + ': dá para juntar na edição quem erra esse.'
      : 'Os estados e a ordem são sorteados para cada pessoa.';
    $('nasceu-obs').textContent = cfg.nasceu
      ? 'Antes de começar, você escolhe onde a pessoa nasceu: esse é o último estado.'
      : 'O último também é sorteado.';
    $('tempo-obs').textContent = cfg.tempo
      ? 'A pessoa tem ' + textoTempo(cfg.tempo) + ' para pôr todos os nomes. O que faltar conta como erro.'
      : 'Sem relógio: a pessoa pensa o quanto quiser.';
    $('som-btn').textContent = 'Som: ' + (cfg.som ? 'ligado' : 'desligado');
  }

  $('qtds').innerHTML = QTDS.map(function (v) { return '<button type="button" class="chip" data-qtd="' + v + '">' + v + '</button>'; }).join('');
  $('niveis').innerHTML = J.niveis.map(function (v) { return '<button type="button" class="chip" data-nivel="' + v.id + '">' + v.nome + '</button>'; }).join('');
  $('primeiros').innerHTML = '<button type="button" class="chip" data-primeiro="">Sorteado</button><button type="button" class="chip" data-primeiro="PR">Paraná</button>';
  $('nasceus').innerHTML = '<button type="button" class="chip" data-nasceu="0">Sorteado</button><button type="button" class="chip" data-nasceu="1">Onde nasceu</button>';
  $('tempos').innerHTML = TEMPOS.map(function (t) {
    return '<button type="button" class="chip" data-tempo="' + t + '">' + rotTempo(t) + '</button>';
  }).join('');
  $('sons').innerHTML = '<button type="button" class="chip" data-som="1">Ligado</button><button type="button" class="chip" data-som="0">Desligado</button>';
  $('sobes').innerHTML = SOBES.map(function (v) {
    return '<button type="button" class="chip" data-sobe="' + v + '">' + (v ? '+' + milhar(v) : 'Não sobe') + '</button>';
  }).join('');

  function trocarAba(nome) {
    var abas = $('ajustes').querySelectorAll('.aba');
    for (var i = 0; i < abas.length; i++) {
      if (abas[i].getAttribute('data-aba') === nome) abas[i].classList.add('on'); else abas[i].classList.remove('on');
    }
    if (nome === 'premio') { $('painel-jogo').classList.add('fora'); $('painel-premio').classList.remove('fora'); }
    else { $('painel-premio').classList.add('fora'); $('painel-jogo').classList.remove('fora'); }
  }

  $('ajustes').addEventListener('click', function (e) {
    var c = e.target.closest ? e.target.closest('button') : null;
    if (!c) return;
    var i, op, valorAntes = escada()[degrau], mexeu = '';
    if (c.hasAttribute('data-aba')) { trocarAba(c.getAttribute('data-aba')); return; }
    if (c.id === 'pr-mais' || c.id === 'pr-menos') {
      cfg.premio = passoEm(PREMIOS, cfg.premio, c.id === 'pr-mais');
      mexeu = 'zera';
    } else if (c.id === 'e1-mais' || c.id === 'e1-menos') {
      cfg.errou1 = passoEm(QUASE, cfg.errou1, c.id === 'e1-mais');
      mexeu = 'mantem';
    } else if (c.id === 'e2-mais' || c.id === 'e2-menos') {
      cfg.errou2 = passoEm(QUASE, cfg.errou2, c.id === 'e2-mais');
      mexeu = 'mantem';
    } else if (c.id === 'teto-mais') {
      op = opcoesTeto();
      for (i = 0; i < op.length && op[i] <= cfg.teto; i++);
      if (i < op.length) cfg.teto = op[i];
      mexeu = 'mantem';
    } else if (c.id === 'teto-menos') {
      op = opcoesTeto();
      for (i = op.length - 1; i >= 0 && op[i] >= cfg.teto; i--);
      if (i >= 0) cfg.teto = op[i];
      mexeu = 'mantem';
    } else if (c.hasAttribute('data-sobe')) {
      var subia = cfg.sobe > 0;
      cfg.sobe = +c.getAttribute('data-sobe');
      // começou a subir agora: o teto (escondido enquanto não subia) fica 5 degraus acima do começo
      if (cfg.sobe > 0 && (!subia || cfg.teto <= cfg.premio)) cfg.teto = cfg.premio + 5 * cfg.sobe;
      mexeu = 'mantem';
    }
    else if (c.hasAttribute('data-degrau')) { degrau = +c.getAttribute('data-degrau'); mexeu = 'degrau'; }
    else if (c.hasAttribute('data-qtd')) cfg.qtd = +c.getAttribute('data-qtd');
    else if (c.hasAttribute('data-nivel')) cfg.nivel = c.getAttribute('data-nivel');
    else if (c.hasAttribute('data-primeiro')) cfg.primeiro = c.getAttribute('data-primeiro');
    else if (c.hasAttribute('data-nasceu')) cfg.nasceu = c.getAttribute('data-nasceu') === '1';
    else if (c.hasAttribute('data-tempo')) cfg.tempo = +c.getAttribute('data-tempo');
    else if (c.hasAttribute('data-som')) { cfg.som = c.getAttribute('data-som') === '1'; if (cfg.som) som.pronto(); }
    else if (c.id === 'fechar-ajustes') { $('ajustes').hidden = true; return; }
    if (mexeu) {
      normalizarEscada();
      if (mexeu === 'zera') degrau = 0; else if (mexeu === 'mantem') manterValor(valorAntes);
      salvarDegrau();
    }
    salvar();
    prepararPlacar();
    pintarAjustes();
  });

  // ------------------------------------------------------------ tela cheia e tela acesa
  function telaCheia() {
    var el = doc.documentElement;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      return;
    }
    var pedir = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!pedir) return;
    try {
      var r = pedir.call(el);
      if (r && r.then) r.then(function () {
        // no Android, trava a tela deitada enquanto estiver em tela cheia
        try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {}
      }).catch(function () {});
    } catch (e) {}
  }
  // Onde o navegador não deixa (iPhone, página embutida), os botões de tela cheia somem.
  var raiz = doc.documentElement;
  if (!((raiz.requestFullscreen && doc.fullscreenEnabled !== false) ||
        (raiz.webkitRequestFullscreen && doc.webkitFullscreenEnabled !== false))) {
    $('cheia-ini').hidden = true;
    $('cheia-btn').hidden = true;
  }

  // Não deixa a tela apagar no meio da gravação (onde o navegador permite).
  var trava = null;
  function manterAcesa() {
    try {
      if (trava || !navigator.wakeLock || doc.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then(function (t) {
        trava = t;
        t.addEventListener('release', function () { trava = null; });
      }).catch(function () {});
    } catch (e) {}
  }

  // ------------------------------------------------------------ botões
  $('comecar').addEventListener('click', comecar);
  $('abrir-ajustes').addEventListener('click', function () { trocarAba('jogo'); pintarAjustes(); $('ajustes').hidden = false; });
  $('cheia-ini').addEventListener('click', telaCheia);
  $('cheia-btn').addEventListener('click', telaCheia);
  $('confirmar').addEventListener('click', function () {
    if (estado === 'jogando') responder();
    else if (estado === 'pronto') conferir();
    else if (estado === 'fim' && $('resultado').hidden) novoJogo();
  });
  $('ver').addEventListener('click', verMapa);
  $('denovo').addEventListener('click', novoJogo);
  $('recomecar').addEventListener('click', novoJogo);
  $('menu-btn').addEventListener('click', function () {
    if (estado === 'trocando' || estado === 'conferindo' || estado === 'contagem') return;
    rel.anda = false;
    pintarAjustes();
    $('pausa').hidden = false;
  });
  $('continuar').addEventListener('click', function () { $('pausa').hidden = true; ligarRelogio(true); });
  $('zoom-mais').addEventListener('click', function () { mudarZoom(true); });
  $('zoom-menos').addEventListener('click', function () { mudarZoom(false); });
  $('som-btn').addEventListener('click', function () {
    cfg.som = !cfg.som;
    salvar();
    pintarAjustes();
    if (cfg.som) som.pronto();
  });

  doc.addEventListener('keydown', function (e) {
    if (e.key === 'f' || e.key === 'F') telaCheia();
    else if (e.key === '+' || e.key === '=') mudarZoom(true);
    else if (e.key === '-') mudarZoom(false);
  });
  doc.addEventListener('visibilitychange', function () {
    if (doc.visibilityState === 'visible') {
      manterAcesa();
      if ($('pausa').hidden) ligarRelogio(true);
    } else {
      rel.anda = false;
    }
  });

  // O iOS só libera o som dentro de um clique ou fim de toque.
  doc.addEventListener('click', som.acorda, true);
  doc.addEventListener('touchend', som.acorda, true);

  // Nada de menu de contexto, zoom ou rolagem atrapalhando o jogo.
  doc.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  doc.addEventListener('dragstart', function (e) { e.preventDefault(); });
  doc.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  doc.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

  window.addEventListener('resize', medir);
  window.addEventListener('orientationchange', function () { setTimeout(medir, 250); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', medir);

  // ------------------------------------------------------------ partida
  montarMapa();
  montarInicio();
  medir();
  prepararPlacar();
  palco.classList.add('pronto');
})();
`;
