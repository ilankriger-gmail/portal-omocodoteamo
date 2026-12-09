// Script do jogo (roda no navegador). Fica como texto porque a página é servida
// como HTML puro, fora do React. Regras para editar: nada de crase nem de "${"
// aqui dentro, porque o arquivo todo é um template string.

export const CLIENTE = String.raw`
(function () {
  'use strict';

  var J = window.JOGO;
  var doc = document;
  var palco = doc.getElementById('palco');
  var mesa = doc.getElementById('mesa');   // boneco, bandejas e placar

  function $(id) { return doc.getElementById(id); }
  function cria(tag, classe, html) {
    var e = doc.createElement(tag);
    if (classe) e.className = classe;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function limita(v, a, b) { return v < a ? a : v > b ? b : v; }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function milhar(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function reais(v) { return 'R$\u00a0' + milhar(v); }
  // 120 -> "2 minutos", 90 -> "90 segundos"
  function textoTempo(t) {
    if (t % 60 === 0) { var m = t / 60; return m + (m === 1 ? ' minuto' : ' minutos'); }
    return t + ' segundos';
  }
  function vibra(v) { try { if (navigator.vibrate) navigator.vibrate(v); } catch (e) {} }
  // Diminui a letra até o texto (um <span> dentro de "el") caber na largura.
  function encaixar(el, largura, maior, menor) {
    var f = maior, miolo = el.firstChild;
    el.style.fontSize = f + 'px';
    while (f > menor && miolo && miolo.offsetWidth > largura) { f -= 1; el.style.fontSize = f + 'px'; }
  }
  var coluna = 300;                 // largura de cada bandeja (muda com a tela)
  // Texto do canto de baixo, à esquerda.
  function dica(html) {
    var el = $('dica');
    el.innerHTML = html ? '<span>' + html + '</span>' : '';
    encaixar(el, coluna - 86, 25, 12);
  }
  // Rótulo do botão grande de baixo.
  function rotulo(texto) {
    var bt = $('conferir');
    bt.innerHTML = '<span>' + texto + '</span>';
    encaixar(bt, coluna - 44, 40, 16);
  }
  // Faixa que narra a conferência ("Fígado" + certo/errado).
  function legenda(texto, cls) {
    var el = $('legenda');
    el.hidden = false;
    el.className = 'legenda' + (cls ? ' ' + cls : '');
    el.firstChild.textContent = texto;
    encaixar(el, coluna - 44 - (cls ? 64 : 0), 40, 16);
  }

  var IC_OK = '<svg class="ic ic-ok" viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
  var IC_NO = '<svg class="ic ic-no" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ------------------------------------------------------------ ajustes salvos
  var PREMIOS = [50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 2500, 3000, 5000, 10000];
  var SOBES = [0, 50, 100, 200, 500];
  var TEMPOS = [0, 30, 45, 60, 90, 120];
  var GUARDA = 'jogo-orgaos-5';
  // premio = quanto vale para a primeira pessoa; quem erra passa a vez e a próxima
  //   pessoa joga valendo "sobe" a mais, até "teto" (500, 600, ... 1.000)
  // marcas = bolinhas "?" mostrando os lugares no corpo (deixa o jogo bem mais fácil)
  // uma = as peças saem uma por vez, em ordem sorteada, e a anterior trava (mais difícil)
  // igual = no corpo todo órgão tem o mesmo tamanho, o tamanho não entrega o lugar (mais difícil)
  var cfg = { premio: 500, sobe: 100, teto: 1000, nivel: 'dificil', tempo: 120, som: true, marcas: false, uma: true, igual: true };

  // ------------------------------------------------------------ público ou gravação
  // Quem abre o link joga a versão do público: sem dinheiro na tela. Para gravar o vídeo,
  // ?gravar=1 liga a versão com o prêmio (e a escada), e o aparelho lembra; ?gravar=0 volta.
  var MODO = 'jogo-orgaos-modo';
  var publico = true;
  (function () {
    var g = null;
    try { g = new URLSearchParams(location.search).get('gravar'); } catch (e) {}
    try {
      if (g === '1') localStorage.setItem(MODO, 'gravar');
      else if (g === '0') localStorage.removeItem(MODO);
      publico = localStorage.getItem(MODO) !== 'gravar';
    } catch (e) { publico = g !== '1'; }
  })();
  var TITULO_GRAVAR = 'Por <span class="tag" id="ini-premio">R$ 500</span><br>você coloca<br>os órgãos no<br><span class="faixa">lugar certo?</span>';

  // ------------------------------------------------------------ escada do prêmio
  var MAX_DEGRAUS = 12;
  function normalizarEscada() {
    cfg.premio = limita(Math.round(cfg.premio) || 500, 1, 1000000);
    cfg.sobe = limita(Math.round(cfg.sobe) || 0, 0, 1000000);
    cfg.teto = limita(Math.round(cfg.teto) || cfg.premio, 1, 100000000);
    if (cfg.sobe > 0) cfg.teto = Math.min(cfg.teto, cfg.premio + (MAX_DEGRAUS - 1) * cfg.sobe);
  }
  // Valores de cada pessoa: [500, 600, 700, 800, 900, 1000]
  function escada() {
    var v = [cfg.premio], x = cfg.premio;
    while (cfg.sobe > 0 && x < cfg.teto && v.length < MAX_DEGRAUS) {
      x = Math.min(x + cfg.sobe, cfg.teto);
      v.push(x);
    }
    return v;
  }
  // Valores que o ajuste "Até" oferece para a escada atual.
  function opcoesTeto() {
    var lim = cfg.premio + (MAX_DEGRAUS - 1) * cfg.sobe;
    return PREMIOS.filter(function (v) { return cfg.sobe > 0 && v > cfg.premio && v <= lim; });
  }

  (function () {
    try {
      var salvo = JSON.parse(localStorage.getItem(GUARDA) || 'null');
      if (!salvo) {
        // ajustes de versões anteriores: aproveita o que ainda vale. O tempo volta para o
        // padrão (2 minutos por pessoa) e, das versões antes do nível Difícil, o nível também.
        salvo = JSON.parse(localStorage.getItem('jogo-orgaos-4') || 'null');
        if (!salvo) {
          salvo = JSON.parse(localStorage.getItem('jogo-orgaos-3') || 'null') ||
            JSON.parse(localStorage.getItem('jogo-orgaos-2') || 'null');
          if (salvo) delete salvo.nivel;
        }
        if (salvo) delete salvo.tempo;
      }
      if (salvo) for (var c in cfg) if (typeof salvo[c] === typeof cfg[c]) cfg[c] = salvo[c];
    } catch (e) {}
    // Também dá para ajustar pelo endereço:
    // ?premio=500&sobe=100&teto=1000&nivel=dificil&tempo=120&dicas=1&uma=0&igual=0
    try {
      var q = new URLSearchParams(location.search);
      var p = parseInt(q.get('premio'), 10);
      if (p > 0 && p <= 1000000) cfg.premio = p;
      var sb = parseInt(q.get('sobe'), 10);
      if (sb >= 0 && sb <= 1000000) cfg.sobe = sb;
      var tt = parseInt(q.get('teto'), 10);
      if (tt > 0 && tt <= 100000000) cfg.teto = tt;
      var t = parseInt(q.get('tempo'), 10);
      if (t >= 0 && t <= 600) cfg.tempo = t;
      if (q.get('nivel')) cfg.nivel = q.get('nivel');
      if (q.get('dicas') === '1' || q.get('dicas') === '0') cfg.marcas = q.get('dicas') === '1';
      if (q.get('uma') === '1' || q.get('uma') === '0') cfg.uma = q.get('uma') === '1';
      if (q.get('igual') === '1' || q.get('igual') === '0') cfg.igual = q.get('igual') === '1';
    } catch (e) {}
    if (!J.niveis.some(function (n) { return n.id === cfg.nivel; })) cfg.nivel = 'medio';
    normalizarEscada();
    cfg.tempo = limita(Math.round(cfg.tempo) || 0, 0, 600);
  })();

  function salvar() { try { localStorage.setItem(GUARDA, JSON.stringify(cfg)); } catch (e) {} }

  // Degrau = em que ponto da escada a rodada está (0 = primeira pessoa). Fica na
  // sessão da aba: recarregar a página no meio da gravação não perde o valor.
  var degrau = 0;
  var valendo = cfg.premio;          // quanto vale a partida que está na tela
  function assinatura() { return cfg.premio + '/' + cfg.sobe + '/' + cfg.teto; }
  function salvarDegrau() {
    try { sessionStorage.setItem('jogo-orgaos-escada', JSON.stringify({ s: assinatura(), d: degrau })); } catch (e) {}
  }
  (function () {
    try {
      var e = JSON.parse(sessionStorage.getItem('jogo-orgaos-escada') || 'null');
      if (e && e.s === assinatura()) degrau = limita(e.d | 0, 0, escada().length - 1);
    } catch (e) {}
  })();
  // Depois de mudar a escada, continua no mesmo valor (ou no maior abaixo dele).
  function manterValor(valor) {
    var e = escada(), d = 0;
    for (var i = 0; i < e.length; i++) if (e[i] <= valor) d = i;
    degrau = d;
  }
  function nivelAtual() { return J.niveis.filter(function (n) { return n.id === cfg.nivel; })[0]; }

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
  // O palco tem 1000 de altura e de 1333 a 2400 de largura, e é escalado para
  // caber na tela. Celular em pé: o palco gira 90 graus, então o jogo continua
  // na horizontal mesmo com a rotação da tela travada.
  var K = 944 / J.ch;               // escala do boneco dentro do palco
  var CORPO_Y = 28, CORPO_W = J.cw * K, MARGEM = 28;
  var RAIO = 92;                    // distância máxima para a peça grudar num lugar
  var G = { W: 0, esc: 1, ox: 0, oy: 0, girar: false, vw: 0, ex: 0, ey: 0 };
  var dedo = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

  function medir() {
    // #area é a parte útil da tela, já sem entalhe e barras do sistema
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
    arrumar(false);
    ajustarTitulo();
  }

  // Posição do toque/mouse nas medidas do palco.
  function noPalco(e) {
    var cx = e.clientX - G.ex, cy = e.clientY - G.ey;
    var lx = G.girar ? cy : cx;
    var ly = G.girar ? G.vw - cx : cy;
    return { x: (lx - G.ox) / G.esc, y: (ly - G.oy) / G.esc };
  }

  // ------------------------------------------------------------ estado
  var estado = 'inicio';            // inicio | contagem | jogando | conferindo | fim
  var rodada = 0;                   // muda a cada jogo: cancela o que estiver agendado
  var pecas = [], lugares = [];
  var arr = null;                   // peça sendo arrastada
  var completo = false, ganhou = false, respostaMostrada = false;
  var vez = -1;                     // jogo de uma peça por vez: índice da última carta virada
  var par = {};                     // órgãos que existem em par (pulmão, rim)
  J.lugares.forEach(function (a) {
    J.lugares.forEach(function (b) { if (a !== b && a.tipo === b.tipo) par[a.tipo] = true; });
  });

  function pos(el, x, y) {
    el.style.setProperty('--x', x + 'px');
    el.style.setProperty('--y', y + 'px');
  }
  function embaralha(v) {
    for (var i = v.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = v[i]; v[i] = v[j]; v[j] = t;
    }
    return v;
  }
  function camada(p, z) { p.el.style.zIndex = z; }
  // Tamanho da peça no corpo. Com "todos iguais", cada órgão cabe na mesma caixa
  // (TAM, na régua do boneco) e o tamanho não entrega onde ele vai; na resposta
  // final as peças voltam ao tamanho de verdade (p.real).
  var TAM = 120;
  function escala(p) { return K * (cfg.igual && !p.real ? TAM / Math.max(p.w, p.h) : 1); }
  // Uma peça está no corpo presa a uma bolinha (p.lugar) ou solta num ponto (p.livre).
  function posta(p) { return !!(p.lugar || p.livre); }
  function virar(p, sim) {
    p.vira = !!sim;
    if (p.vira) p.pv.classList.add('vira'); else p.pv.classList.remove('vira');
  }

  // ------------------------------------------------------------ montar o tabuleiro
  function montar() {
    pecas.forEach(function (p) { p.el.remove(); p.cel.remove(); p.selo.remove(); });
    lugares.forEach(function (l) { l.el.remove(); });
    pecas = []; lugares = [];
    if (cfg.marcas) palco.classList.remove('livre'); else palco.classList.add('livre');

    var ids = nivelAtual().lugares;
    var defs = J.lugares.filter(function (d) { return ids.indexOf(d.id) >= 0; });

    defs.forEach(function (d) {
      var el = cria('div', 'lg', '<i>?</i>');
      mesa.appendChild(el);
      lugares.push({ def: d, el: el, x: 0, y: 0, peca: null });
    });

    var ordem = embaralha(defs.slice());
    var metade = Math.ceil(ordem.length / 2);
    ordem.forEach(function (d, i) {
      var o = J.orgaos[d.tipo];
      var el = cria('div', 'pc', '<div class="pi"><div class="pa"><div class="pv">' + o.svg + '</div></div></div>');
      el.setAttribute('data-i', i);
      el.style.width = o.w + 'px';
      el.style.height = o.h + 'px';
      if (Math.min(o.w, o.h) < 112) {
        // peça pequena: área de toque invisível maior que o desenho
        var svg = el.querySelector('svg');
        var area = doc.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        area.setAttribute('cx', o.w / 2);
        area.setAttribute('cy', o.h / 2);
        area.setAttribute('rx', Math.max(o.w / 2, 50));
        area.setAttribute('ry', Math.max(o.h / 2, 50));
        area.setAttribute('fill', '#000');
        area.setAttribute('fill-opacity', '0');
        area.setAttribute('stroke', 'none');
        area.setAttribute('class', 'folga');
        svg.insertBefore(area, svg.firstChild);
      }
      var cel = cria('div', 'cel', '<div class="fan">' + o.svg + '</div><div class="nm"><span>' + o.nome + '</span></div><span class="mk">' + IC_OK + IC_NO + '</span>' +
        '<div class="verso"><b>?</b><span>Toque</span></div>');
      cel.setAttribute('data-i', i);
      var selo = cria('div', 'selo', '<i>' + IC_OK + IC_NO + '</i>');
      mesa.appendChild(cel);
      mesa.appendChild(el);
      mesa.appendChild(selo);
      var pi = el.firstChild, pa = pi.firstChild;
      pecas.push({
        i: i, tipo: d.tipo, nome: o.nome, w: o.w, h: o.h,
        el: el, pi: pi, pa: pa, pv: pa.firstChild, selo: selo,
        cel: cel, fan: cel.firstChild, nm: cel.children[1], verso: cel.children[3],
        lado: i < metade ? 0 : 1, viraCasa: !!d.vira, vira: false, giro: 0,
        lugar: null, livre: null, alvo: null, aberta: !cfg.uma, travada: false, real: false,
        casa: { x: 0, y: 0, s: 1 }, x: 0, y: 0, s: 1, z: 100, certa: null
      });
    });

    // No corpo, as peças menores ficam por cima das maiores (nenhuma some).
    pecas.slice().sort(function (a, b) { return b.w * b.h - a.w * a.h; }).forEach(function (p, n) { p.z = 100 + n; });
    pecas.forEach(function (p) { virar(p, p.viraCasa); });
    // uma por vez: todas as cartas começam viradas para baixo
    vez = -1;
    if (cfg.uma) pecas.forEach(function (p) { p.cel.classList.add('fechada'); p.el.classList.add('fechada'); });

    completo = false; ganhou = false; respostaMostrada = false;
    arrumar(false);
    prepararPlacar();
    montarInicio();
  }

  // Calcula onde fica cada lugar, cada casa da bandeja e cada peça.
  function arrumar(modo) {
    if (!G.W) return;
    var W = G.W, x0 = W / 2 - CORPO_W / 2;
    var col = x0 - 24 - MARGEM;
    coluna = col;
    palco.style.setProperty('--col', col + 'px');
    encaixar($('dica'), col - 86, 25, 12);
    encaixar($('conferir'), col - 44, 40, 16);
    if (!$('legenda').hidden) encaixar($('legenda'), col - 44 - ($('legenda').className.length > 7 ? 64 : 0), 40, 16);

    lugares.forEach(function (l) {
      l.x = x0 + l.def.x * K;
      l.y = CORPO_Y + l.def.y * K;
      pos(l.el, l.x, l.y);
    });

    var topo = MARGEM, alt = 1000 - 150 - topo, vao = 14;
    [0, 1].forEach(function (lado) {
      var lista = pecas.filter(function (p) { return p.lado === lado; });
      var n = lista.length;
      if (!n) return;
      var m = null;
      for (var cols = 1; cols <= 4; cols++) {
        var lin = Math.ceil(n / cols);
        var cw = Math.min(320, (col - vao * (cols - 1)) / cols);
        var ch = Math.min(340, (alt - vao * (lin - 1)) / lin);
        var nh = limita(ch * 0.2, 30, 46);
        var s = Math.min(cw - 26, ch - nh - 22);
        if (!m || s > m.s + 1) m = { cols: cols, lin: lin, cw: cw, ch: ch, nh: nh, s: s };
      }
      var gw = m.cols * m.cw + vao * (m.cols - 1), gh = m.lin * m.ch + vao * (m.lin - 1);
      var gx = (lado === 0 ? MARGEM : W - MARGEM - col) + (col - gw) / 2;
      var gy = topo + (alt - gh) / 2;
      lista.forEach(function (p, idx) {
        var c = idx % m.cols, r = Math.floor(idx / m.cols);
        var naLinha = r === m.lin - 1 ? n - r * m.cols : m.cols;
        var x = gx + (m.cols - naLinha) * (m.cw + vao) / 2 + c * (m.cw + vao);
        var y = gy + r * (m.ch + vao);
        var t = Math.min(m.s / p.w, m.s / p.h, 1.12);
        var cy = 12 + (m.ch - m.nh - 16) / 2;
        p.cel.style.width = m.cw + 'px';
        p.cel.style.height = m.ch + 'px';
        pos(p.cel, x, y);
        p.fan.style.top = cy + 'px';
        p.fan.firstChild.style.cssText = 'left:' + (-p.w / 2) + 'px;top:' + (-p.h / 2) + 'px;transform:scale(' + (p.viraCasa ? -t : t) + ',' + t + ')';
        p.verso.style.fontSize = Math.round(m.s * 0.62) + 'px';
        p.nm.style.height = m.nh + 'px';
        p.nm.style.lineHeight = (m.nh - 8) + 'px';
        encaixar(p.nm, m.cw - 26, Math.round(limita(m.nh * 0.62, 17, 28)), 11);
        p.fonte = parseFloat(p.nm.style.fontSize);
        p.casa = { x: x + m.cw / 2, y: y + cy, s: t };
      });
    });

    // todos os nomes com o mesmo tamanho de letra (o do nome mais apertado)
    var letra = pecas.reduce(function (m, p) { return Math.min(m, p.fonte || 28); }, 28);
    pecas.forEach(function (p) { p.nm.style.fontSize = letra + 'px'; });

    pecas.forEach(function (p) {
      if (arr && arr.p === p) return;
      if (p.lugar) por(p, p.lugar.x, p.lugar.y, escala(p), modo);
      else if (p.livre) por(p, x0 + p.livre.bx * K, CORPO_Y + p.livre.by * K, escala(p), modo);
      else por(p, p.casa.x, p.casa.y, p.casa.s, modo);
    });
  }

  // Coloca a peça com o centro em (x, y). modo: false (na hora), true (rápido) ou 'lento'.
  function por(p, x, y, s, modo) {
    p.x = x; p.y = y; p.s = s;
    p.el.classList.remove('anim', 'lento');
    if (modo) p.el.classList.add(modo === 'lento' ? 'lento' : 'anim');
    p.el.style.transform = 'translate(' + (x - p.w / 2) + 'px,' + (y - p.h / 2) + 'px)';
    p.pi.style.transform = 'scale(' + s + ')' + (p.giro ? ' rotate(' + p.giro + 'deg)' : '');
    pos(p.selo, x + 24, y - 24);
  }

  // Pulmão e rim viram para o lado do corpo em que foram postos.
  function virarPeloLado(p, bx) {
    if (!par[p.tipo]) return;
    var d = bx - J.cw / 2;
    if (d > 12) virar(p, true); else if (d < -12) virar(p, false);
  }

  // A peça p saiu da bolinha l (se a bolinha já for de outra peça, não mexe).
  function esvaziar(l, p) {
    if (l.peca !== p) return;
    l.peca = null;
    l.el.classList.remove('cheio');
  }

  function ocupar(p, l, modo) {
    if (p.lugar && p.lugar !== l) esvaziar(p.lugar, p);
    p.lugar = l;
    p.livre = null;
    l.peca = p;
    l.el.classList.add('cheio');
    virarPeloLado(p, l.def.x);
    p.giro = 0;
    por(p, l.x, l.y, escala(p), modo);
    camada(p, p.z);
    p.el.classList.add('posta');
  }

  // Jogo sem bolinhas: a peça fica no ponto do corpo onde foi solta
  // (bx, by nas medidas do desenho do boneco).
  function pousar(p, bx, by, modo) {
    p.livre = { bx: bx, by: by };
    virarPeloLado(p, bx);
    p.giro = 0;
    por(p, G.W / 2 - CORPO_W / 2 + bx * K, CORPO_Y + by * K, escala(p), modo);
    camada(p, p.z);
    p.el.classList.add('posta');
  }

  // Ponto do palco -> ponto do boneco, se estiver dentro do corpo. Quem solta um
  // pouco para fora da beirada não perde a peça: ela é puxada para dentro.
  function noCorpo(x, y) {
    var bx = (x - (G.W / 2 - CORPO_W / 2)) / K, by = (y - CORPO_Y) / K;
    var folga = 34, b = J.borda, topo = b[0][0], fundo = b[b.length - 1][0];
    if (by >= topo - 4 && by <= fundo + folga) {
      // pescoço e tronco: meia largura do corpo nessa altura
      var yy = limita(by, topo, fundo), xe = b[b.length - 1][1];
      for (var i = 1; i < b.length; i++) {
        if (yy <= b[i][0]) {
          xe = b[i - 1][1] + (b[i][1] - b[i - 1][1]) * (yy - b[i - 1][0]) / (b[i][0] - b[i - 1][0]);
          break;
        }
      }
      if (bx >= xe - folga && bx <= J.cw - xe + folga) {
        return { bx: limita(bx, xe + 8, J.cw - xe - 8), by: Math.min(by, fundo - 8) };
      }
    }
    var c = J.cabeca, dx = bx - c.cx, dy = by - c.cy;
    var fora = (dx * dx) / (c.rx * c.rx) + (dy * dy) / (c.ry * c.ry);
    var comFolga = (dx * dx) / ((c.rx + folga) * (c.rx + folga)) + (dy * dy) / ((c.ry + folga) * (c.ry + folga));
    if (comFolga > 1) return null;
    if (fora > 0.9) { var f = Math.sqrt(0.9 / fora); bx = c.cx + dx * f; by = c.cy + dy * f; }
    return { bx: bx, by: by };
  }

  function praCasa(p, modo) {
    if (p.lugar) { esvaziar(p.lugar, p); p.lugar = null; }
    p.livre = null;
    p.el.classList.remove('posta');
    virar(p, p.viraCasa);
    p.giro = 0;
    por(p, p.casa.x, p.casa.y, p.casa.s, modo);
    if (!modo) { camada(p, 60); return; }
    camada(p, 900);
    var r = rodada;
    setTimeout(function () {
      if (r === rodada && !posta(p) && !(arr && arr.p === p)) camada(p, 60);
    }, 320);
  }

  // ------------------------------------------------------------ uma peça por vez
  // Vira a carta da peça i: ela passa a ser a única que pode ser mexida.
  function abrir(i, comSom) {
    var p = pecas[i];
    if (!p || p.aberta) return;
    p.aberta = true;
    if (i > vez) vez = i;
    p.cel.classList.remove('fechada', 'pronta', 'virou');
    p.el.classList.remove('fechada');
    void p.cel.offsetWidth;
    p.cel.classList.add('virou');
    if (comSom) som.vira();
  }
  function travar(p) {
    p.travada = true;
    p.el.classList.add('travada');
  }
  // Recado rápido no canto (depois volta o texto normal).
  var recado = 0;
  function avisar(html) {
    var r = rodada;
    dica(html);
    clearTimeout(recado);
    recado = setTimeout(function () { if (r === rodada) atualizar(); }, 1900);
  }
  function balancar(el, classe) {
    el.classList.remove(classe);
    void el.offsetWidth;
    el.classList.add(classe);
  }
  // No jogo de uma por vez: esta peça pode ser pega agora? Se for a próxima
  // carta ainda fechada, vira (e a peça anterior trava de vez).
  function liberar(p) {
    if (!cfg.uma) return true;
    if (p.travada) {
      balancar(p.pa, 'treme');
      som.trava();
      vibra(30);
      avisar('Essa já travou.<br>Não dá para mudar');
      return false;
    }
    if (p.aberta) return true;
    var atual = pecas[vez];
    if (p.i !== vez + 1) return false;
    if (atual && !posta(atual)) {
      balancar(atual.cel, 'vez');
      som.trava();
      avisar('Primeiro coloque<br>este órgão no corpo');
      return false;
    }
    if (atual) travar(atual);
    abrir(p.i, true);
    balancar(p.pa, 'pulo');
    atualizar();
    return true;
  }

  // ------------------------------------------------------------ arrastar e soltar
  function maisPerto(x, y) {
    var achado = null, menor = RAIO * RAIO;
    lugares.forEach(function (l) {
      // uma por vez: bolinha ocupada é de peça travada, não dá para tomar o lugar
      if (cfg.uma && l.peca) return;
      var d = (l.x - x) * (l.x - x) + (l.y - y) * (l.y - y);
      if (d < menor) { menor = d; achado = l; }
    });
    return achado;
  }

  // Qual peça está embaixo do toque? Vale o desenho tocado ou a casa da bandeja;
  // se não for nenhum dos dois, procura uma peça do corpo bem perto do dedo.
  function pecaEm(alvo, pt) {
    var a = alvo && alvo.closest ? alvo.closest('.pc') : null;
    if (a) return { p: pecas[+a.getAttribute('data-i')], naPeca: true };
    a = alvo && alvo.closest ? alvo.closest('.cel') : null;
    if (a) {
      var q = pecas[+a.getAttribute('data-i')];
      return q && !posta(q) ? { p: q, naPeca: false } : null;
    }
    // (só vale para toque no fundo do palco, nunca por cima de botão ou cartão)
    if (alvo !== palco && alvo !== mesa) return null;
    var perto = null;
    pecas.forEach(function (p) {
      if (!posta(p) || p.travada) return;
      var s = escala(p);
      if (Math.abs(pt.x - p.x) > p.w * s / 2 + 16 || Math.abs(pt.y - p.y) > p.h * s / 2 + 16) return;
      if (!perto || p.z > perto.z) perto = p;
    });
    return perto ? { p: perto, naPeca: true } : null;
  }

  function baixar(e) {
    som.acorda();
    manterAcesa();
    if (estado !== 'jogando') return;
    if (arr) {
      // já existe um arrasto: outro dedo é ignorado; o mesmo ponteiro de novo
      // quer dizer que o "soltar" anterior se perdeu
      if (e.pointerId !== arr.id) return;
      largar(true);
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var pt = noPalco(e);
    var achada = pecaEm(e.target, pt);
    if (!achada || !achada.p) return;
    if (!liberar(achada.p)) return;
    e.preventDefault();

    // de onde a peça saiu: uma bolinha, um ponto do corpo ou a bandeja (null)
    var p = achada.p, origem = p.lugar || p.livre;
    if (p.lugar) { esvaziar(p.lugar, p); p.lugar = null; }
    p.livre = null;
    p.el.classList.remove('posta');
    var toque = e.pointerType === 'touch';
    arr = {
      p: p, id: e.pointerId, origem: origem,
      px: pt.x, py: pt.y, x0: pt.x, y0: pt.y, andou: false,
      ox: p.x - pt.x, oy: p.y - pt.y,
      // no dedo a peça sobe um pouco, para não ficar escondida embaixo dele
      ax: toque || !achada.naPeca ? 0 : p.x - pt.x,
      ay: toque ? -Math.min(110, 40 / G.esc) : (achada.naPeca ? p.y - pt.y : 0),
      alvo: null, t: performance.now(), raf: 0
    };
    try { palco.setPointerCapture(e.pointerId); } catch (err) {}
    p.el.classList.remove('anim', 'lento');
    p.el.classList.add('arr');
    doc.body.classList.add('arrastando');
    camada(p, 1000);
    p.giro = -4;
    som.pega();
    vibra(8);
    quadro(arr.t);
  }

  function quadro(agora) {
    if (!arr) return;
    var dt = limita(agora - arr.t, 0, 60);
    arr.t = agora;
    var f = 1 - Math.exp(-dt / 60);
    arr.ox += (arr.ax - arr.ox) * f;
    arr.oy += (arr.ay - arr.oy) * f;
    var x = limita(arr.px + arr.ox, 24, G.W - 24), y = limita(arr.py + arr.oy, 24, 976);
    por(arr.p, x, y, escala(arr.p) * 1.07, false);
    var l = cfg.marcas ? maisPerto(x, y) : null;
    if (l !== arr.alvo) {
      if (arr.alvo) arr.alvo.el.classList.remove('alvo');
      if (l) l.el.classList.add('alvo');
      arr.alvo = l;
    }
    olhar(x, y);
    arr.raf = requestAnimationFrame(quadro);
  }

  function mover(e) {
    if (!arr || e.pointerId !== arr.id) return;
    var pt = noPalco(e);
    arr.px = pt.x;
    arr.py = pt.y;
    // só conta como arrasto depois de andar uns 8 px na tela
    if (!arr.andou && Math.abs(pt.x - arr.x0) + Math.abs(pt.y - arr.y0) > 8 / G.esc) arr.andou = true;
  }

  function soltar(e) {
    if (!arr || e.pointerId !== arr.id) return;
    var valeu = e.type === 'pointerup';
    if (valeu) mover(e);
    // toque sem arrastar não muda nada: a peça volta para onde estava
    largar(!valeu || !arr.andou);
  }

  if (window.PointerEvent) {
    palco.addEventListener('pointerdown', baixar);
    palco.addEventListener('pointermove', mover);
    palco.addEventListener('pointerup', soltar);
    palco.addEventListener('pointercancel', soltar);
    palco.addEventListener('lostpointercapture', function (e) { if (e.target === palco) soltar(e); });
  } else {
    // Navegadores antigos, sem "pointer events": toque e mouse separados.
    var dedos = function (e, tipo, fn) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        fn({
          type: tipo, pointerId: 't' + t.identifier, pointerType: 'touch', button: 0,
          clientX: t.clientX, clientY: t.clientY, target: e.target,
          preventDefault: function () { e.preventDefault(); }
        });
      }
    };
    var rato = function (e, tipo) {
      return {
        type: tipo, pointerId: 'mouse', pointerType: 'mouse', button: e.button,
        clientX: e.clientX, clientY: e.clientY, target: e.target,
        preventDefault: function () { e.preventDefault(); }
      };
    };
    palco.addEventListener('touchstart', function (e) { dedos(e, 'pointerdown', baixar); }, { passive: false });
    palco.addEventListener('touchmove', function (e) { dedos(e, 'pointermove', mover); }, { passive: false });
    palco.addEventListener('touchend', function (e) { dedos(e, 'pointerup', soltar); });
    palco.addEventListener('touchcancel', function (e) { dedos(e, 'pointercancel', soltar); });
    palco.addEventListener('mousedown', function (e) { baixar(rato(e, 'pointerdown')); });
    window.addEventListener('mousemove', function (e) { mover(rato(e, 'pointermove')); });
    window.addEventListener('mouseup', function (e) { soltar(rato(e, 'pointerup')); });
  }
  window.addEventListener('blur', function () { if (arr) largar(true); });

  function largar(cancelado) {
    var a = arr;
    if (!a) return;
    cancelAnimationFrame(a.raf);
    var p = a.p;
    var x = limita(a.px + a.ox, 24, G.W - 24), y = limita(a.py + a.oy, 24, 976);
    if (a.alvo) a.alvo.el.classList.remove('alvo');
    arr = null;
    try { palco.releasePointerCapture(a.id); } catch (err) {}
    p.el.classList.remove('arr');
    doc.body.classList.remove('arrastando');
    olhar(null);

    var ficou = false;
    if (cfg.marcas) {
      // com bolinhas: gruda na mais próxima
      var l = cancelado ? a.origem : maisPerto(x, y);
      if (l) {
        var outro = l.peca;
        if (outro && outro !== p) {
          // lugar ocupado: troca as duas peças (ou devolve a outra para a bandeja)
          if (a.origem && a.origem !== l) ocupar(outro, a.origem, true); else praCasa(outro, true);
        }
        ocupar(p, l, true);
        ficou = true;
      }
    } else {
      // sem bolinhas: fica onde foi solta, desde que seja em cima do corpo
      var c = cancelado ? a.origem : noCorpo(x, y);
      if (c) { pousar(p, c.bx, c.by, true); ficou = true; }
    }
    if (!ficou) praCasa(p, true);
    if (!cancelado) {
      if (ficou) { som.encaixe(); vibra(12); } else som.volta();
    }
    atualizar();
  }

  // ------------------------------------------------------------ placar e botões
  function prepararPlacar() {
    var bt = $('conferir');
    bt.hidden = false;
    bt.disabled = true;
    bt.className = 'bt bt-verde';
    rotulo('Conferir');
    $('legenda').hidden = true;
    $('menu-btn').disabled = false;
    dica('Arraste cada órgão<br>até o lugar certo');

    var e = escada();
    degrau = limita(degrau, 0, e.length - 1);
    valendo = e[degrau];
    var texto = reais(valendo), n = texto.length;
    var valor = $('premio').querySelector('b');
    valor.textContent = texto;
    valor.style.fontSize = (n <= 6 ? 46 : n === 7 ? 42 : n === 8 ? 38 : n === 9 ? 33 : 28) + 'px';
    var ip = $('ini-premio');     // só existe na versão de gravar
    if (ip) ip.textContent = texto;
    pintarRegras();

    rel.resta = cfg.tempo;
    rel.seg = -1;
    rel.anda = false;
    mostrarRelogio();
    ajustarTitulo();
  }

  function atualizar() {
    if (estado !== 'jogando') return;
    var n = pecas.length;
    var postas = pecas.filter(posta).length;
    var falta = n - postas, tudo = falta === 0;
    var bt = $('conferir');
    bt.disabled = !tudo;
    rotulo(tudo || !postas ? 'Conferir' : (falta === 1 ? 'Falta 1' : 'Faltam ' + falta));
    if (tudo) bt.classList.add('chama'); else bt.classList.remove('chama');
    clearTimeout(recado);
    var texto = tudo ? 'Tudo no lugar?<br>Aperte conferir'
      : postas ? postas + ' de ' + n + '<br>no corpo'
      : 'Arraste cada órgão<br>até o lugar certo';
    if (cfg.uma) {
      // a próxima carta só fica pronta para virar quando a peça aberta já está no corpo
      var atual = pecas[vez], prox = pecas[vez + 1];
      var pronta = atual && posta(atual) && prox ? prox : null;
      pecas.forEach(function (p) { if (p === pronta) p.cel.classList.add('pronta'); else p.cel.classList.remove('pronta'); });
      if (!tudo) {
        texto = pronta ? 'Vire a próxima carta<br>(esta peça trava)'
          : postas ? postas + ' de ' + n + ' no corpo.<br>Arraste este órgão'
          : 'Um órgão por vez:<br>arraste até o lugar certo';
      }
    }
    dica(texto);
    if (tudo && !completo) som.pronto();
    completo = tudo;
  }

  // Tela inicial: só o essencial, grande, para ler no vídeo ("Só 1 minuto" e
  // "Tem que acertar todos"). O valor da vez já aparece no título.
  function pintarRegras() {
    var rt = $('regra-tempo');
    rt.hidden = !cfg.tempo;
    rt.lastChild.textContent = 'Só ' + textoTempo(cfg.tempo || 120);
  }

  // Diminui a letra do bloco até ele caber na largura.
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
    // a coluna de texto vai até pouco antes do desenho da direita (centro em 80% da
    // largura, ~590 de largura contando os órgãos soltos); nas telas mais quadradas
    // isso aperta o texto
    var largura = Math.min(G.W * 0.62 - 60, G.W * 0.80 - 76 - 590 / 2 - 40), f = 156;
    // os dois avisos ficam lado a lado; se para caber a letra ficar pequena demais
    // (telas mais quadradas), um vai embaixo do outro, grandes
    var reg = $('regras');
    reg.classList.remove('empilha');
    caber(reg, largura, 40, 34);
    if (reg.offsetWidth > largura) { reg.classList.add('empilha'); caber(reg, largura, 40, 16); }
    // o título encolhe até caber na largura e até a coluna toda caber na altura
    t.style.fontSize = f + 'px';
    while (f > 56 && (t.offsetWidth > largura || alturaDe(t.parentNode) > 930)) {
      f -= 4;
      t.style.fontSize = f + 'px';
    }
  }

  // ------------------------------------------------------------ cronômetro
  var rel = { resta: 0, antes: 0, anda: false, seg: -1 };

  function mostrarRelogio() {
    var el = $('relogio');
    if (estado === 'conferindo' || estado === 'fim') return;
    if (!cfg.tempo) { el.hidden = true; return; }
    var s = Math.max(0, Math.ceil(rel.resta)), longo = s >= 60;
    el.hidden = false;
    el.className = 'relogio' + (longo ? ' longo' : '') + (s <= 10 && estado === 'jogando' ? ' aperto' : '');
    el.querySelector('b').textContent = longo ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : s;
    el.querySelector('span').textContent = longo ? 'min' : 'seg';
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
      if (s <= 10 && s > 0) som.tic(s <= 3);
    }
    if (rel.resta <= 0) {
      rel.anda = false;
      som.alarme();
      conferir(true);
    }
  }, 100);

  // ------------------------------------------------------------ começar
  function comecar() {
    if (estado !== 'inicio') return;
    som.acorda();
    manterAcesa();
    estado = 'contagem';
    var r = ++rodada;
    $('inicio').classList.add('saiu');
    palco.classList.remove('inicio');
    espera(540)
      .then(function () { return cfg.tempo > 0 && r === rodada ? contagem(r) : null; })
      .then(function () {
        if (r !== rodada) return;
        estado = 'jogando';
        rel.resta = cfg.tempo;
        rel.seg = -1;
        ligarRelogio(true);
        mostrarRelogio();
        if (cfg.uma) { abrir(0, true); balancar(pecas[0].pa, 'pulo'); }
        atualizar();
      });
  }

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

  // ------------------------------------------------------------ conferir
  async function conferir(porTempo) {
    if (estado !== 'jogando') return;
    if (arr) largar(true);
    estado = 'conferindo';
    var r = ++rodada;
    rel.anda = false;
    palco.classList.add('travado', 'fim');

    var bt = $('conferir'), plc = $('relogio');
    bt.hidden = true;
    bt.classList.remove('chama');
    legenda(porTempo ? 'Tempo esgotado!' : 'Conferindo...', '');
    dica('');
    $('menu-btn').disabled = true;
    plc.classList.remove('aperto');
    boca('surpreso');
    clearTimeout(recado);
    pecas.forEach(function (p) { abrir(p.i, false); p.cel.classList.remove('pronta'); });

    julgar();
    function porLugar(a, b) { return a.y - b.y || a.x - b.x; }
    // Suspense: primeiro as certas, de cima para baixo; as erradas ficam para o fim.
    var ordem = pecas.filter(function (p) { return p.certa; }).sort(porLugar)
      .concat(pecas.filter(function (p) { return posta(p) && !p.certa; }).sort(porLugar))
      .concat(pecas.filter(function (p) { return !posta(p); }));
    var n = pecas.length, acertos = 0, errou = false;

    function placar() {
      plc.hidden = false;
      plc.className = 'relogio placar' + (n > 9 && acertos > 9 ? ' longo' : '');
      plc.querySelector('b').textContent = acertos + '/' + n;
      plc.querySelector('span').textContent = 'acertos';
    }

    som.rufo(porTempo ? 1.3 : 0.8);
    await espera(porTempo ? 1500 : 950);
    if (r !== rodada) return;
    placar();

    for (var i = 0; i < ordem.length; i++) {
      var p = ordem[i];
      if (p.certa) acertos++; else errou = true;
      marcar(p, acertos);
      placar();
      await espera(errou ? 430 : (n > 10 ? 520 : 620));
      if (r !== rodada) return;
    }

    await espera(520);
    if (r !== rodada) return;
    veredito(acertos, n);
  }

  // Decide o que está certo e qual é o lugar de cada peça (p.alvo).
  function julgar() {
    pecas.forEach(function (p) { p.certa = false; p.alvo = null; });
    if (cfg.marcas) {
      // com bolinhas: vale a bolinha do órgão
      pecas.forEach(function (p) {
        if (p.lugar && p.lugar.def.tipo === p.tipo) { p.certa = true; p.alvo = p.lugar; }
      });
    } else {
      // sem bolinhas: vale a região do corpo onde o órgão fica. Nos órgãos em
      // par (pulmão, rim), cada região só aceita uma peça: uma de cada lado.
      pecas.forEach(function (p) {
        if (!p.livre) return;
        for (var i = 0; i < lugares.length; i++) {
          var l = lugares[i], z = l.def.zona;
          if (l.def.tipo !== p.tipo || pecas.some(function (q) { return q.alvo === l; })) continue;
          if (p.livre.bx >= z[0] && p.livre.bx <= z[2] && p.livre.by >= z[1] && p.livre.by <= z[3]) {
            p.certa = true;
            p.alvo = l;
            break;
          }
        }
      });
    }
    // para as erradas (e as que ficaram na bandeja), o lugar é um do mesmo órgão que sobrou
    pecas.forEach(function (p) {
      if (p.alvo) return;
      for (var i = 0; i < lugares.length; i++) {
        var l = lugares[i];
        if (l.def.tipo === p.tipo && !pecas.some(function (q) { return q.alvo === l; })) { p.alvo = l; break; }
      }
    });
  }

  function marcar(p, acertos) {
    var cls = p.certa ? 'ok' : 'no';
    legenda(p.nome, cls);
    p.cel.classList.remove('vez');
    void p.cel.offsetWidth;
    p.cel.classList.add(cls, 'vez');
    if (posta(p)) {
      // sem bolinhas, a peça certa "encaixa": vai para o ponto exato do órgão
      if (p.certa && p.livre) pousar(p, p.alvo.def.x, p.alvo.def.y, true);
      p.selo.className = 'selo ' + cls;
      p.pa.classList.remove('pulo', 'treme');
      void p.pa.offsetWidth;
      p.pa.classList.add(p.certa ? 'pulo' : 'treme');
    }
    if (p.certa) { som.certo(acertos); vibra(15); } else { som.errado(); vibra([40, 40, 80]); }
  }

  // Errou e a escada ainda tem degraus: a próxima pessoa joga valendo mais (só na versão de gravar).
  function passaAVez() { return !publico && !ganhou && escada().length > 1; }

  // Quanto tempo a pessoa levou ("45 segundos", "1:23"); sem relógio, nada.
  function tempoGasto() {
    if (!cfg.tempo) return '';
    var s = limita(Math.round(cfg.tempo - Math.max(0, rel.resta)), 1, cfg.tempo);
    return s < 60 ? s + (s === 1 ? ' segundo' : ' segundos') : Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  function veredito(acertos, n) {
    estado = 'fim';
    ganhou = acertos === n;
    // Tem que acertar todos. Quem ganha zera a escada; quem erra passa a vez
    // e a próxima pessoa joga valendo o degrau de cima (parado no teto).
    var e = escada();
    if (!publico) {
      degrau = ganhou ? 0 : Math.min(degrau + 1, e.length - 1);
      salvarDegrau();
    }
    $('menu-btn').disabled = false;
    var cartao = $('resultado').firstChild, titulo = $('res-titulo');
    var tempo = publico && ganhou ? tempoGasto() : '';
    cartao.className = 'cartao res ' + (ganhou ? 'ganhou' : 'perdeu');
    $('res-acima').textContent = ganhou ? 'Acertou tudo!' : 'Não foi dessa vez!';
    titulo.innerHTML = !ganhou ? acertos + ' de ' + n
      : publico ? '<span class="tag">' + n + ' de ' + n + '</span>'
      : 'Ganhou <span class="tag">' + reais(valendo) + '</span>';
    $('res-abaixo').textContent = !ganhou ? (acertos === 1 ? 'peça no lugar certo' : 'peças no lugar certo')
      : publico ? 'Todos no lugar certo' + (tempo ? ' em ' + tempo : '')
      : n + ' de ' + n + ' no lugar certo';
    $('res-prox').hidden = !passaAVez();
    $('res-prox').lastChild.textContent = reais(e[degrau]);
    $('ver').textContent = ganhou ? 'Ver o corpo' : 'Ver resposta';
    $('denovo').textContent = passaAVez() ? 'Próxima pessoa' : 'Jogar de novo';
    $('desafiar').hidden = !publico;
    desafio = ganhou
      ? 'Coloquei os ' + n + ' órgãos no lugar certo' + (tempo ? ' em ' + tempo : '') + '. Duvido você conseguir!'
      : 'Acertei ' + acertos + ' de ' + n + ' órgãos no lugar certo. Duvido você fazer melhor!';
    $('resultado').hidden = false;
    // prêmio com muitos dígitos: encolhe o título até caber
    var f = ganhou ? 112 : 92;
    titulo.style.fontSize = f + 'px';
    while (f > 48 && cartao.offsetWidth > G.W - 90) { f -= 6; titulo.style.fontSize = f + 'px'; }

    if (ganhou) {
      boca('feliz');
      som.vitoria();
      confete();
      vibra([60, 60, 60, 60, 200]);
      pecas.forEach(function (p) { if (p.tipo === 'coracao') { p.pa.classList.remove('pulo'); p.pa.classList.add('bate'); } });
    } else {
      boca('triste');
      som.derrota();
    }
  }

  // Depois do resultado: mostra o tabuleiro (com a resposta certa, se a pessoa errou).
  function fecharResultado() {
    $('resultado').hidden = true;
    $('legenda').hidden = true;
    var bt = $('conferir');
    bt.hidden = false;
    bt.disabled = false;
    bt.className = 'bt bt-tinta';
    rotulo(passaAVez() ? 'Próxima pessoa' : 'Jogar de novo');
    var n = pecas.length, acertos = pecas.filter(function (p) { return p.certa; }).length;
    dica(ganhou ? 'Corpo montado!<br>' + (publico ? 'Acertou ' + n + ' de ' + n : 'Ganhou ' + reais(valendo))
      : passaAVez() ? 'Esta é a resposta.<br>Próxima pessoa: ' + reais(escada()[degrau])
      : 'Esta é a resposta.<br>Acertou ' + acertos + ' de ' + n);
    if (!ganhou && !respostaMostrada) mostrarResposta();
    else if (ganhou) tamanhoReal(pecas, 250);
  }

  // No fim, os órgãos voltam ao tamanho de verdade: a última imagem do vídeo
  // fica como um mapa do corpo.
  function tamanhoReal(lista, atraso) {
    if (!cfg.igual) return;
    var r = rodada;
    setTimeout(function () {
      if (r !== rodada) return;
      lista.forEach(function (p) {
        if (!posta(p) || p.real) return;
        p.real = true;
        if (p.lugar) por(p, p.lugar.x, p.lugar.y, escala(p), 'lento');
        else por(p, G.W / 2 - CORPO_W / 2 + p.livre.bx * K, CORPO_Y + p.livre.by * K, escala(p), 'lento');
      });
    }, atraso);
  }

  function mostrarResposta() {
    respostaMostrada = true;
    var r = rodada;
    var erradas = pecas.filter(function (p) { return !p.certa; });
    tamanhoReal(pecas.filter(function (p) { return p.certa; }), 250);
    erradas.forEach(function (p, i) {
      p.selo.className = 'selo';
      var l = p.alvo;
      if (!l) return;
      setTimeout(function () {
        if (r !== rodada) return;
        camada(p, 950);
        p.real = cfg.igual;      // vai para o lugar certo já no tamanho de verdade
        if (cfg.marcas) ocupar(p, l, 'lento'); else pousar(p, l.def.x, l.def.y, 'lento');
        camada(p, 950);
        som.pega();
        setTimeout(function () { if (r === rodada) camada(p, p.z); }, 620);
      }, 250 + i * 280);
    });
  }

  function novoJogo() {
    rodada++;
    if (arr) largar(true);
    estado = 'inicio';
    rel.anda = false;
    $('resultado').hidden = true;
    $('pausa').hidden = true;
    $('contagem').hidden = true;
    $('confete').innerHTML = '';
    palco.classList.remove('travado', 'fim');
    boca('neutro');
    olhar(null);
    montar();
    palco.classList.add('inicio');
    $('inicio').classList.remove('saiu');
  }

  // ------------------------------------------------------------ carinha do boneco
  var BOCAS = {
    neutro: 'M303,176 Q320,190 337,176',
    feliz: 'M299,171 Q320,203 341,171 Z',
    triste: 'M304,187 Q320,172 336,187',
    surpreso: 'M311,180 a9,10 0 1,0 18,0 a9,10 0 1,0 -18,0 Z'
  };
  function boca(tipo) {
    var b = $('corpo').querySelector('.boca');
    if (!b) return;
    b.setAttribute('d', BOCAS[tipo]);
    b.setAttribute('fill', tipo === 'feliz' || tipo === 'surpreso' ? '#1b1d4d' : 'none');
  }
  // Os olhos acompanham a peça que está sendo arrastada.
  function olhar(x, y) {
    var olhos = $('corpo').querySelectorAll('.olho');
    var dx = 0, dy = 0;
    if (x != null) {
      var vx = x - G.W / 2, vy = y - (CORPO_Y + 156 * K);
      var d = Math.sqrt(vx * vx + vy * vy) || 1;
      var f = Math.min(1, d / 160) * 4.5;
      dx = vx / d * f;
      dy = vy / d * f;
    }
    for (var i = 0; i < olhos.length; i++) olhos[i].style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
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

  // ------------------------------------------------------------ tela inicial
  function montarInicio() {
    var ids = nivelAtual().lugares;
    var html = '<div class="ini-boneco">' + J.corpo;
    if (cfg.marcas) {
      J.lugares.forEach(function (d) {
        if (ids.indexOf(d.id) >= 0) html += '<div class="lg" style="--x:' + d.x + 'px;--y:' + d.y + 'px"><i>?</i></div>';
      });
    } else {
      html += '<div class="ini-duvida">?</div>';
    }
    var soltos = [['coracao', 40, 330, -14, 0], ['cerebro', 596, 150, 12, 0.7], ['baco', 598, 560, 10, 1.3], ['estomago', 40, 905, -9, 1.9], ['rim', 590, 880, 12, 2.5]];
    soltos.forEach(function (s) {
      var o = J.orgaos[s[0]];
      html += '<div class="solto" style="margin:' + (s[2] - o.h / 2) + 'px 0 0 ' + (s[1] - o.w / 2) + 'px;animation-delay:-' + s[4] + 's">' +
        '<div style="transform:rotate(' + s[3] + 'deg)">' + o.svg + '</div></div>';
    });
    $('ini-arte').innerHTML = html + '</div>';
  }

  // ------------------------------------------------------------ ajustes
  function descreverNivel(n) {
    var conta = {}, ordem = [];
    J.lugares.forEach(function (d) {
      if (n.lugares.indexOf(d.id) < 0) return;
      if (!conta[d.tipo]) { conta[d.tipo] = 0; ordem.push(d.tipo); }
      conta[d.tipo]++;
    });
    var nomes = ordem.map(function (t) {
      var o = J.orgaos[t];
      return (conta[t] > 1 ? conta[t] + ' ' + (o.plural || o.nome) : o.nome).toLowerCase();
    });
    return n.lugares.length + ' peças: ' + nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] + '.';
  }

  function pintarAjustes() {
    $('pr-valor').textContent = reais(cfg.premio);
    var e = escada();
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
      if (c.hasAttribute('data-nivel')) on = c.getAttribute('data-nivel') === cfg.nivel;
      else if (c.hasAttribute('data-tempo')) on = +c.getAttribute('data-tempo') === cfg.tempo;
      else if (c.hasAttribute('data-som')) on = (c.getAttribute('data-som') === '1') === cfg.som;
      else if (c.hasAttribute('data-marcas')) on = (c.getAttribute('data-marcas') === '1') === cfg.marcas;
      else if (c.hasAttribute('data-uma')) on = (c.getAttribute('data-uma') === '1') === cfg.uma;
      else if (c.hasAttribute('data-igual')) on = (c.getAttribute('data-igual') === '1') === cfg.igual;
      else if (c.hasAttribute('data-sobe')) on = +c.getAttribute('data-sobe') === cfg.sobe;
      else if (c.hasAttribute('data-degrau')) on = +c.getAttribute('data-degrau') === degrau;
      if (on) c.classList.add('on'); else c.classList.remove('on');
    }
    $('nivel-obs').textContent = descreverNivel(nivelAtual());
    $('dicas-obs').textContent = cfg.marcas
      ? 'Mais fácil: cada bolinha "?" no corpo marca o lugar de um órgão.'
      : 'Mais difícil: corpo em branco, a pessoa solta o órgão onde acha que fica.';
    $('igual-obs').textContent = cfg.igual
      ? 'Mais difícil: todo órgão do mesmo tamanho, o tamanho não entrega o lugar.'
      : 'Mais fácil: cada órgão no tamanho de verdade.';
    $('uma-obs').textContent = cfg.uma
      ? 'Mais difícil: um órgão por vez, sorteado. Virou a próxima, o anterior trava.'
      : 'Mais fácil: todos à mostra, dá para trocar de lugar até conferir.';
    $('som-btn').textContent = 'Som: ' + (cfg.som ? 'ligado' : 'desligado');
  }

  $('niveis').innerHTML = J.niveis.map(function (n) {
    return '<button type="button" class="chip" data-nivel="' + n.id + '">' + n.nome + '</button>';
  }).join('');
  $('tempos').innerHTML = TEMPOS.map(function (t) {
    return '<button type="button" class="chip" data-tempo="' + t + '">' + (t ? (t >= 120 ? t / 60 + ' min' : t + ' s') : 'Sem tempo') + '</button>';
  }).join('');
  $('sons').innerHTML = '<button type="button" class="chip" data-som="1">Ligado</button><button type="button" class="chip" data-som="0">Desligado</button>';
  $('dicas').innerHTML = '<button type="button" class="chip" data-marcas="0">Sem dicas</button><button type="button" class="chip" data-marcas="1">Com bolinhas</button>';
  $('umas').innerHTML = '<button type="button" class="chip" data-uma="1">Uma por vez</button><button type="button" class="chip" data-uma="0">Todas juntas</button>';
  $('iguais').innerHTML = '<button type="button" class="chip" data-igual="1">Todos iguais</button><button type="button" class="chip" data-igual="0">Tamanho real</button>';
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
    var antes = cfg.nivel, marcasAntes = cfg.marcas, umaAntes = cfg.uma, igualAntes = cfg.igual, i, op;
    // escada: 'zera' volta para a primeira pessoa; 'mantem' fica no mesmo valor
    var valorAntes = escada()[degrau], mexeu = '';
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
    } else if (c.hasAttribute('data-sobe')) { cfg.sobe = +c.getAttribute('data-sobe'); mexeu = 'mantem'; }
    else if (c.hasAttribute('data-degrau')) { degrau = +c.getAttribute('data-degrau'); mexeu = 'degrau'; }
    else if (c.hasAttribute('data-nivel')) cfg.nivel = c.getAttribute('data-nivel');
    else if (c.hasAttribute('data-tempo')) cfg.tempo = +c.getAttribute('data-tempo');
    else if (c.hasAttribute('data-som')) { cfg.som = c.getAttribute('data-som') === '1'; if (cfg.som) som.pronto(); }
    else if (c.hasAttribute('data-marcas')) cfg.marcas = c.getAttribute('data-marcas') === '1';
    else if (c.hasAttribute('data-uma')) cfg.uma = c.getAttribute('data-uma') === '1';
    else if (c.hasAttribute('data-igual')) cfg.igual = c.getAttribute('data-igual') === '1';
    else if (c.id === 'fechar-ajustes') { $('ajustes').hidden = true; return; }
    if (mexeu) {
      normalizarEscada();
      if (mexeu === 'zera') degrau = 0; else if (mexeu === 'mantem') manterValor(valorAntes);
      salvarDegrau();
    }
    salvar();
    if (cfg.nivel !== antes || cfg.marcas !== marcasAntes || cfg.uma !== umaAntes || cfg.igual !== igualAntes) montar(); else prepararPlacar();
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

  // ------------------------------------------------------------ desafiar um amigo
  // Abre a janela de compartilhar do celular com o resultado e o link do jogo. Onde ela não
  // existe (notebook), copia o texto com o link; se nem isso der, abre o WhatsApp.
  var desafio = '', avisoDesafio = 0;
  function desafiar() {
    var url = location.protocol === 'file:' ? location.href : location.origin + location.pathname;
    var sp = $('desafiar').querySelector('span');
    function avisa(msg) {
      sp.textContent = msg;
      clearTimeout(avisoDesafio);
      avisoDesafio = setTimeout(function () { sp.textContent = 'Desafiar um amigo'; }, 2400);
    }
    function zap() {
      try { window.open('https://wa.me/?text=' + encodeURIComponent(desafio + ' ' + url), '_blank'); } catch (e) {}
    }
    function copiar() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(desafio + ' ' + url).then(function () { avisa('Link copiado!'); }, zap);
      } else zap();
    }
    if (navigator.share) {
      var r = null;
      try { r = navigator.share({ title: 'Você coloca os órgãos no lugar certo?', text: desafio, url: url }); } catch (e) { copiar(); return; }
      // desistiu de compartilhar: não faz nada; outro erro: copia
      if (r && r.catch) r.catch(function (e) { if (!e || e.name !== 'AbortError') copiar(); });
      return;
    }
    copiar();
  }

  // ------------------------------------------------------------ botões
  $('desafiar').addEventListener('click', desafiar);
  $('comecar').addEventListener('click', comecar);
  $('abrir-ajustes').addEventListener('click', function () { trocarAba('jogo'); pintarAjustes(); $('ajustes').hidden = false; });
  $('cheia-ini').addEventListener('click', telaCheia);
  $('cheia-btn').addEventListener('click', telaCheia);
  $('conferir').addEventListener('click', function () { if (estado === 'fim') novoJogo(); else conferir(false); });
  $('ver').addEventListener('click', fecharResultado);
  $('denovo').addEventListener('click', novoJogo);
  $('recomecar').addEventListener('click', novoJogo);
  $('menu-btn').addEventListener('click', function () {
    if (estado === 'conferindo' || estado === 'contagem') return;
    if (arr) largar(true);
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
  if (publico) palco.classList.add('publico');
  else $('titulo').innerHTML = TITULO_GRAVAR;
  $('credito').hidden = !publico;
  $('corpo').innerHTML = J.corpo;
  medir();
  montar();
  palco.classList.add('pronto');
})();
`;
