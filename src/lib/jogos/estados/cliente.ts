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
  var TODAS = J.ufs.map(function (u) { return u.uf; }).filter(function (uf) { return uf !== 'DF'; });

  var IC_OK = '<svg class="ic" viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';

  // ------------------------------------------------------------ ajustes salvos
  var PREMIOS = [50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 2500, 3000, 5000, 10000];
  var SOBES = [0, 50, 100, 200, 500];
  var QTDS = [5, 8, 10, 12, 15];
  var TEMPOS = [0, 5, 10, 15, 20];
  var GUARDA = 'jogo-estados-1';
  // premio = quanto vale; com "sobe", quem erra passa a vez e a próxima pessoa joga valendo mais, até "teto"
  // qtd = quantos estados; primeiro = UF que abre todas as rodadas ('' = sorteado)
  // nasceu = o último estado é onde a pessoa nasceu; tempo = segundos para cada estado (0 = sem tempo)
  var cfg = { premio: 1000, sobe: 0, teto: 1000, qtd: 10, nivel: 'medio', primeiro: 'PR', nasceu: true, tempo: 0, som: true };

  var MAX_DEGRAUS = 12;
  function normalizarEscada() {
    cfg.premio = limita(Math.round(cfg.premio) || 1000, 1, 1000000);
    cfg.sobe = limita(Math.round(cfg.sobe) || 0, 0, 1000000);
    cfg.teto = limita(Math.round(cfg.teto) || cfg.premio, 1, 100000000);
    if (cfg.sobe > 0) cfg.teto = Math.min(cfg.teto, cfg.premio + (MAX_DEGRAUS - 1) * cfg.sobe);
  }
  function escada() {
    var v = [cfg.premio], x = cfg.premio;
    while (cfg.sobe > 0 && x < cfg.teto && v.length < MAX_DEGRAUS) {
      x = Math.min(x + cfg.sobe, cfg.teto);
      v.push(x);
    }
    return v;
  }
  function opcoesTeto() {
    var lim = cfg.premio + (MAX_DEGRAUS - 1) * cfg.sobe;
    return PREMIOS.filter(function (v) { return cfg.sobe > 0 && v > cfg.premio && v <= lim; });
  }

  (function () {
    try {
      var salvo = JSON.parse(localStorage.getItem(GUARDA) || 'null');
      if (salvo) for (var c in cfg) if (typeof salvo[c] === typeof cfg[c]) cfg[c] = salvo[c];
    } catch (e) {}
    // Também dá para ajustar pelo endereço:
    // ?premio=1000&sobe=0&teto=1000&qtd=10&nivel=medio&primeiro=PR&nasceu=1&tempo=0
    try {
      var q = new URLSearchParams(location.search), n;
      n = parseInt(q.get('premio'), 10); if (n > 0 && n <= 1000000) cfg.premio = n;
      n = parseInt(q.get('sobe'), 10); if (n >= 0 && n <= 1000000) cfg.sobe = n;
      n = parseInt(q.get('teto'), 10); if (n > 0 && n <= 100000000) cfg.teto = n;
      n = parseInt(q.get('qtd'), 10); if (n > 0) cfg.qtd = n;
      n = parseInt(q.get('tempo'), 10); if (n >= 0 && n <= 120) cfg.tempo = n;
      if (q.get('nivel')) cfg.nivel = q.get('nivel');
      if (q.get('primeiro') !== null) cfg.primeiro = q.get('primeiro').toUpperCase() === 'SORTEADO' ? '' : q.get('primeiro').toUpperCase();
      if (q.get('nasceu') === '1' || q.get('nasceu') === '0') cfg.nasceu = q.get('nasceu') === '1';
    } catch (e) {}
    if (!J.niveis.some(function (v) { return v.id === cfg.nivel; })) cfg.nivel = 'medio';
    if (cfg.primeiro && !POR_UF[cfg.primeiro]) cfg.primeiro = 'PR';
    cfg.qtd = limita(Math.round(cfg.qtd) || 10, 3, 20);
    cfg.tempo = limita(Math.round(cfg.tempo) || 0, 0, 120);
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
  var estado = 'inicio';      // inicio | nasceu | jogando | julgando | fim
  var rodada = 0;             // muda a cada jogo: cancela o que estiver agendado
  var fila = [];              // UFs da rodada, em ordem
  var vez = 0;                // índice do estado da vez
  var acertos = 0;
  var sel = null;             // UF tocada (ainda não confirmada)
  var nasceuUF = null;
  var ganhou = false;
  var mapa = { x: 0, y: 0, s: 1, svg: null, paths: {}, siglas: {} };

  function regiaoSlug(r) { return { 'Norte': 'norte', 'Nordeste': 'nordeste', 'Centro-Oeste': 'co', 'Sudeste': 'sudeste', 'Sul': 'sul' }[r] || 'co'; }
  function tamSigla(u) { return u.area > 15000 ? 34 : u.area > 6000 ? 28 : u.area > 2000 ? 21 : 15; }

  // O mapa: um <path> por UF e, por cima, as siglas (escondidas até o estado ser achado).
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
  }

  // Calcula onde ficam o painel e o mapa (o mapa ocupa o que sobra à direita).
  function arrumar() {
    if (!G.W) return;
    var W = G.W;
    var pw = Math.max(540, Math.round(W * 0.34));
    palco.style.setProperty('--pw', pw + 'px');
    var livre = W - MARGEM - pw - 40 - MARGEM;
    var s = Math.min(livre / J.w, 950 / J.h);
    var mw = J.w * s, mh = J.h * s;
    mapa.s = s;
    mapa.x = MARGEM + pw + 40 + (livre - mw) / 2;
    mapa.y = (1000 - mh) / 2;
    var el = $('mapa');
    el.style.left = mapa.x + 'px';
    el.style.top = mapa.y + 'px';
    el.style.width = mw + 'px';
    el.style.height = mh + 'px';
    encaixar($('nome-uf'), pw - 70, 96, 30);
    encaixar($('placar'), pw - 20, 56, 30);
    encaixar($('confirmar'), pw - 64 - 22 - 40, 48, 22);
    posicionarBaloes();
  }

  // ------------------------------------------------------------ balões com o nome do estado
  // lado = 'cima' ou 'baixo' do ponto do estado
  function balao(uf, tipo, lado, titulo, nome) {
    var el = cria('div', 'balao ' + tipo + ' ' + lado, '<b><small>' + titulo + '</small>' + nome + '</b>');
    el.setAttribute('data-lado', lado);
    el.setAttribute('data-uf', uf);
    $('baloes').appendChild(el);
    posicionarBaloes();
    return el;
  }
  function posicionarBaloes() {
    var caixas = [].slice.call($('baloes').children).map(function (b) {
      var u = POR_UF[b.getAttribute('data-uf')];
      var x = mapa.x + u.lx * mapa.s, y = mapa.y + u.ly * mapa.s;
      var w = b.firstChild.offsetWidth, h = b.firstChild.offsetHeight, dx = 0;
      // não deixa o balão sair do palco pelos lados...
      if (x - w / 2 < 12) dx = 12 - (x - w / 2);
      if (x + w / 2 > G.W - 12) dx = (G.W - 12) - (x + w / 2);
      // ...nem por cima ou por baixo (aí ele vai para o outro lado do estado)
      var lado = b.getAttribute('data-lado');
      if (lado === 'cima' && y - 30 - h < 8) lado = 'baixo';
      else if (lado === 'baixo' && y + 30 + h > 992) lado = 'cima';
      return { b: b, x: x, y: y, w: w, h: h, dx: dx, lado: lado, oy: 0 };
    });
    function topo(c) { return (c.lado === 'cima' ? c.y - 30 - c.h : c.y + 30) + c.oy; }
    function cabe(c) { var t = topo(c); return t >= 8 && t + c.h <= 992; }
    function bate(a, c) {
      var ax = a.x + a.dx - a.w / 2, cx = c.x + c.dx - c.w / 2;
      return !(ax + a.w + 10 <= cx || cx + c.w + 10 <= ax || topo(a) + a.h + 10 <= topo(c) || topo(c) + c.h + 10 <= topo(a));
    }
    function vira(c) { c.lado = c.lado === 'cima' ? 'baixo' : 'cima'; }
    // Os dois balões bateram (estados vizinhos): primeiro tenta trocar um deles de lado;
    // se não der, afasta o de cima para cima (ou o de baixo para baixo).
    if (caixas.length === 2 && bate(caixas[0], caixas[1])) {
      var a = caixas[0], c = caixas[1], resolvido = false;
      [c, a].forEach(function (k) {
        if (resolvido) return;
        vira(k);
        if (cabe(k) && !bate(a, c)) resolvido = true; else vira(k);
      });
      if (!resolvido) {
        var alto = topo(a) <= topo(c) ? a : c, baixo = alto === a ? c : a;
        var precisa = topo(alto) + alto.h + 10 - topo(baixo);
        if (topo(alto) - precisa >= 8) alto.oy -= precisa; else baixo.oy += precisa;
      }
    }
    caixas.forEach(function (k) {
      k.b.style.setProperty('--x', k.x + 'px');
      k.b.style.setProperty('--y', (k.y + k.oy) + 'px');
      k.b.style.setProperty('--dx', k.dx + 'px');
      k.b.classList.remove('cima', 'baixo');
      k.b.classList.add(k.lado);
    });
  }
  function limparBaloes() { $('baloes').innerHTML = ''; }

  // ------------------------------------------------------------ sorteio dos estados
  function lerRecentes() {
    try { return JSON.parse(sessionStorage.getItem('jogo-estados-recentes') || '[]') || []; } catch (e) { return []; }
  }
  function salvarRecentes(v) { try { sessionStorage.setItem('jogo-estados-recentes', JSON.stringify(v)); } catch (e) {} }

  // Monta a fila da rodada: o primeiro fixo (se houver), depois do mais fácil para o mais
  // difícil, e por último o estado onde a pessoa nasceu. Evita repetir os da pessoa anterior.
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
    f = f.concat(escolhidos);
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
    pintarRegras();
    $('relogio').hidden = true;
    ajustarTitulo();
  }

  function pintarPlacar() {
    var n = fila.length;
    $('placar').firstChild.textContent = acertos + ' de ' + n;
    encaixar($('placar'), (parseFloat(palco.style.getPropertyValue('--pw')) || 560) - 20, 56, 30);
    var bs = $('bolinhas');
    if (bs.children.length !== n) {
      var h = '';
      for (var i = 0; i < n; i++) h += '<i></i>';
      bs.innerHTML = h;
    }
    for (var j = 0; j < n; j++) {
      var cls = j < acertos ? 'ok' : (j === vez && estado === 'jogando') ? 'vez' : '';
      if (bs.children[j].className !== 'no') bs.children[j].className = cls;
    }
  }

  // Tela inicial: só o essencial, grande, para ler no vídeo.
  function pintarRegras() {
    var rt = $('regra-tempo');
    rt.hidden = !cfg.tempo;
    rt.lastChild.textContent = cfg.tempo + ' s por estado';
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
    // o mapa da direita: no máximo 70% do tamanho, sem sair da tela; a coluna de texto vai
    // até pouco antes dele
    var ms = Math.min(0.7, (G.W * 0.44 - 50) / J.w), mw = J.w * ms;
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

  // ------------------------------------------------------------ cronômetro (por estado)
  var rel = { resta: 0, antes: 0, anda: false, seg: -1 };

  function mostrarRelogio() {
    var el = $('relogio');
    if (!cfg.tempo || estado !== 'jogando') { if (!cfg.tempo) el.hidden = true; return; }
    var s = Math.max(0, Math.ceil(rel.resta));
    el.hidden = false;
    el.className = 'relogio' + (s <= 3 ? ' aperto' : '');
    el.querySelector('b').textContent = s;
  }
  function ligarRelogio(sim) {
    rel.anda = !!sim && cfg.tempo > 0 && estado === 'jogando';
    rel.antes = performance.now();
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
      if (s <= 3 && s > 0) som.tic(true);
    }
    if (rel.resta <= 0) {
      rel.anda = false;
      som.alarme();
      if (sel) { mapa.paths[sel].classList.remove('sel'); sel = null; }
      errou(null);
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
    acertos = 0;
    var r = ++rodada;
    estado = 'trocando';
    $('inicio').classList.add('saiu');
    palco.classList.remove('inicio');
    pintarPlacar();
    setTimeout(function () { if (r === rodada) perguntar(0); }, 450);
  }

  function perguntar(i) {
    vez = i;
    sel = null;
    estado = 'jogando';
    var uf = fila[i];
    $('nome-uf').innerHTML = '<span>' + POR_UF[uf].nome + '</span>';
    $('ultimo').hidden = !(nasceuUF && i === fila.length - 1);
    var pw = parseFloat(palco.style.getPropertyValue('--pw')) || 560;
    encaixar($('nome-uf'), pw - 70, 96, 30);
    var card = $('pergunta');
    card.classList.remove('nova');
    void card.offsetWidth;
    card.classList.add('nova');
    var bt = $('confirmar');
    bt.disabled = true;
    bt.className = 'bt bt-verde';
    rotuloConfirmar('Toque no mapa');
    pintarPlacar();
    som.bip(false);
    if (cfg.tempo) {
      rel.resta = cfg.tempo;
      rel.seg = -1;
      ligarRelogio(true);
      mostrarRelogio();
    }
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
      var dx = u.lx - p.x, dy = u.ly - p.y, d = dx * dx + dy * dy;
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
    if (mapa.paths[uf].classList.contains('ok')) return;
    selecionar(uf);
  });

  function selecionar(uf) {
    if (sel) mapa.paths[sel].classList.remove('sel');
    sel = uf;
    var p = mapa.paths[uf];
    p.classList.add('sel');
    p.parentNode.appendChild(p);       // por cima dos vizinhos: o contorno grosso aparece inteiro
    som.pega();
    vibra(8);
    var bt = $('confirmar');
    bt.disabled = false;
    bt.classList.add('chama');
    rotuloConfirmar('É esse!');
  }

  function responder() {
    if (estado !== 'jogando' || !sel) return;
    var uf = sel, certo = fila[vez], r = rodada;
    estado = 'julgando';
    rel.anda = false;
    sel = null;
    mapa.paths[uf].classList.remove('sel');
    var bt = $('confirmar');
    bt.disabled = true;
    bt.classList.remove('chama');
    if (uf !== certo) { errou(uf); return; }
    acertos++;
    mapa.paths[uf].classList.add('ok');
    mapa.siglas[uf].classList.add('on', 'forte');
    rotuloConfirmar('Acertou!');
    pintarPlacar();
    som.certo(acertos);
    vibra(15);
    setTimeout(function () {
      if (r !== rodada) return;
      if (acertos >= fila.length) fim(true); else perguntar(vez + 1);
    }, 950);
  }

  // Errou (uf = o estado escolhido) ou acabou o tempo (uf = null): mostra os dois no mapa.
  function errou(uf) {
    estado = 'julgando';
    rel.anda = false;
    var certo = fila[vez], r = rodada;
    var bt = $('confirmar');
    bt.disabled = true;
    bt.classList.remove('chama');
    rotuloConfirmar(uf ? 'Errou!' : 'Acabou o tempo!');
    // os dois balões vão para lados opostos: o do estado mais ao norte fica em cima
    var certoAcima = !uf || POR_UF[certo].ly <= POR_UF[uf].ly;
    if (uf) {
      mapa.paths[uf].classList.add('no');
      mapa.siglas[uf].classList.add('forte');
      balao(uf, 'no', certoAcima ? 'baixo' : 'cima', 'Esse é', POR_UF[uf].nome);
    }
    var p = mapa.paths[certo];
    p.classList.add('era');
    p.parentNode.appendChild(p);
    mapa.siglas[certo].classList.add('forte');
    balao(certo, 'era', certoAcima ? 'cima' : 'baixo', uf ? 'Era aqui' : 'Acabou o tempo · era aqui', POR_UF[certo].nome);
    var bs = $('bolinhas').children;
    if (bs[vez]) bs[vez].className = 'no';
    som.errado();
    vibra([40, 40, 80]);
    setTimeout(function () { if (r === rodada) fim(false); }, 2600);
  }

  // ------------------------------------------------------------ resultado
  function passaAVez() { return !ganhou && escada().length > 1; }

  function fim(venceu) {
    estado = 'fim';
    ganhou = venceu;
    palco.classList.add('travado');
    var e = escada();
    degrau = venceu ? 0 : Math.min(degrau + 1, e.length - 1);
    salvarDegrau();
    var n = fila.length;
    var cartao = $('resultado').firstChild, titulo = $('res-titulo');
    cartao.className = 'cartao res ' + (venceu ? 'ganhou' : 'perdeu');
    $('res-acima').textContent = venceu ? 'Acertou os ' + n + '!' : 'Não foi dessa vez!';
    titulo.innerHTML = venceu ? 'Ganhou <span class="tag">' + reais(valendo) + '</span>' : acertos + ' de ' + n;
    $('res-abaixo').textContent = venceu ? 'Todos os estados no lugar certo' : (acertos === 1 ? 'estado certo' : 'estados certos');
    $('res-prox').hidden = !passaAVez();
    $('res-prox').lastChild.textContent = reais(e[degrau]);
    $('denovo').textContent = passaAVez() ? 'Próxima pessoa' : 'Jogar de novo';
    $('resultado').hidden = false;
    var f = venceu ? 112 : 92;
    titulo.style.fontSize = f + 'px';
    while (f > 48 && cartao.offsetWidth > G.W - 90) { f -= 6; titulo.style.fontSize = f + 'px'; }
    if (venceu) {
      som.vitoria();
      confete();
      vibra([60, 60, 60, 60, 200]);
    } else {
      som.derrota();
    }
  }

  // Depois do resultado: o mapa inteiro, com as siglas e uma cor por região.
  function verMapa() {
    $('resultado').hidden = true;
    limparBaloes();
    // o cartão da esquerda vira o resumo: quanto ganhou, ou o estado em que errou
    $('ultimo').hidden = true;
    $('pergunta').querySelector('.rot-p').textContent = ganhou ? 'Ganhou' : 'Errou no';
    $('nome-uf').innerHTML = '<span>' + (ganhou ? reais(valendo) : POR_UF[fila[vez]].nome) + '</span>';
    encaixar($('nome-uf'), (parseFloat(palco.style.getPropertyValue('--pw')) || 560) - 70, 96, 30);
    $('mapa').classList.add('final');
    J.ufs.forEach(function (u) { mapa.siglas[u.uf].classList.add('on'); });
    var bt = $('confirmar');
    bt.disabled = false;
    bt.className = 'bt bt-tinta';
    rotuloConfirmar(passaAVez() ? 'Próxima pessoa' : 'Jogar de novo');
  }

  function novoJogo() {
    rodada++;
    estado = 'inicio';
    rel.anda = false;
    sel = null;
    acertos = 0;
    fila = [];
    nasceuUF = null;
    ganhou = false;
    ['resultado', 'pausa', 'nasceu'].forEach(function (id) { $(id).hidden = true; });
    $('confete').innerHTML = '';
    limparBaloes();
    palco.classList.remove('travado');
    $('mapa').classList.remove('final');
    montarMapa();
    $('bolinhas').innerHTML = '';
    $('pergunta').querySelector('.rot-p').textContent = 'Ache no mapa';
    var bt = $('confirmar');
    bt.className = 'bt bt-verde';
    bt.disabled = true;
    prepararPlacar();
    palco.classList.add('inicio');
    $('inicio').classList.remove('saiu');
  }

  function confete() {
    var caixa = $('confete');
    if (!caixa.animate) return;
    var cores = ['#12b56d', '#ff3b55', '#2f6df6', '#ffffff', '#ff7ac1', '#ffd84d'];
    for (var i = 0; i < 150; i++) {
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
    var e = escada();
    $('pr-valor').textContent = reais(cfg.premio);
    $('teto-valor').textContent = cfg.sobe > 0 ? reais(cfg.teto) : '—';
    if (cfg.sobe > 0) $('teto-passo').classList.remove('off'); else $('teto-passo').classList.add('off');
    $('sobe-obs').textContent = e.length > 1
      ? 'Quem erra passa a vez: a próxima pessoa joga valendo ' + reais(cfg.sobe) + ' a mais, até ' + reais(e[e.length - 1]) + '.'
      : 'O prêmio fica igual para todo mundo.';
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
      : 'O primeiro estado também é sorteado.';
    $('nasceu-obs').textContent = cfg.nasceu
      ? 'Antes de começar, você escolhe onde a pessoa nasceu: esse é o último estado.'
      : 'O último estado também é sorteado.';
    $('som-btn').textContent = 'Som: ' + (cfg.som ? 'ligado' : 'desligado');
  }

  $('qtds').innerHTML = QTDS.map(function (v) { return '<button type="button" class="chip" data-qtd="' + v + '">' + v + '</button>'; }).join('');
  $('niveis').innerHTML = J.niveis.map(function (v) { return '<button type="button" class="chip" data-nivel="' + v.id + '">' + v.nome + '</button>'; }).join('');
  $('primeiros').innerHTML = '<button type="button" class="chip" data-primeiro="PR">Paraná</button><button type="button" class="chip" data-primeiro="">Sorteado</button>';
  $('nasceus').innerHTML = '<button type="button" class="chip" data-nasceu="1">Onde nasceu</button><button type="button" class="chip" data-nasceu="0">Sorteado</button>';
  $('tempos').innerHTML = TEMPOS.map(function (t) {
    return '<button type="button" class="chip" data-tempo="' + t + '">' + (t ? t + ' s' : 'Sem tempo') + '</button>';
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
    if (c.id === 'pr-mais') {
      for (i = 0; i < PREMIOS.length - 1 && PREMIOS[i] <= cfg.premio; i++);
      cfg.premio = PREMIOS[i];
      mexeu = 'zera';
    } else if (c.id === 'pr-menos') {
      for (i = PREMIOS.length - 1; i > 0 && PREMIOS[i] >= cfg.premio; i--);
      cfg.premio = PREMIOS[i];
      mexeu = 'zera';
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
      cfg.sobe = +c.getAttribute('data-sobe');
      // começou a subir agora: o teto padrão fica 5 degraus acima do começo
      if (cfg.sobe > 0 && cfg.teto <= cfg.premio) cfg.teto = cfg.premio + 5 * cfg.sobe;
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
    else if (estado === 'fim' && $('resultado').hidden) novoJogo();
  });
  $('ver').addEventListener('click', verMapa);
  $('denovo').addEventListener('click', novoJogo);
  $('recomecar').addEventListener('click', novoJogo);
  $('menu-btn').addEventListener('click', function () {
    if (estado === 'julgando' || estado === 'trocando') return;
    rel.anda = false;
    pintarAjustes();
    $('pausa').hidden = false;
  });
  $('continuar').addEventListener('click', function () { $('pausa').hidden = true; ligarRelogio(true); });
  $('som-btn').addEventListener('click', function () {
    cfg.som = !cfg.som;
    salvar();
    pintarAjustes();
    if (cfg.som) som.pronto();
  });

  doc.addEventListener('keydown', function (e) {
    if (e.key === 'f' || e.key === 'F') telaCheia();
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
