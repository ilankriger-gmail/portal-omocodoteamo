// Script do jogo da casa (roda no navegador). Fica como texto porque a página é servida como HTML
// puro, fora do React. Regras para editar: nada de crase nem de "${" aqui dentro, porque o arquivo
// todo é um template string. Som, confete, tela cheia, relógio e o palco que gira no celular em pé
// são os mesmos dos outros jogos (src/lib/jogos/objetos/cliente.ts).
//
// A regra: pode encostar e pode cruzar uma linha; não pode passar por cima dela. Cada pedacinho de
// linha já feito fica guardado com a direção da linha ali (numa grade de baldes, para achar depressa o
// que está perto do dedo). O dedo está "por cima" quando anda junto de uma linha já feita (a menos de
// PERTO do risco) e na direção dela, para um lado ou para o outro (até uns 15 graus de diferença).
// Somando esses pedaços, passou de LIMITE: perdeu. Pegar um pouquinho na linha (cruzando, fechando
// um canto) não chega lá; só perde quem fica em cima dela, correndo junto. O próprio traço também
// conta (voltar por cima dele é passar por cima), mas só a parte que já ficou para trás do dedo.
//
// Padrão: sem tirar o dedo da tela (a casa sai de um traço só; tirou o dedo, acabou). Terminou sem
// passar por cima: a IA olha o desenho e diz se tem telhado, porta e 2 janelas (POST em
// /api/jogos/casa/julgar; a versão de teste publicada como página do Claude põe a sua própria função
// em window.JOGO_CASA_IA). Se a IA não responder, quem grava confere na mão (Faltou / Valeu!).

export const CLIENTE = String.raw`
(function () {
  'use strict';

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
  function reais(v) { return 'R$ ' + milhar(v); }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function vibra(v) { try { if (navigator.vibrate) navigator.vibrate(v); } catch (e) {} }
  // 60 -> "1 minuto" (tela inicial); 90 -> "90 segundos"
  function textoTempo(t) {
    if (t % 60 === 0) { var m = t / 60; return m + (m === 1 ? ' minuto' : ' minutos'); }
    return t + ' segundos';
  }
  // 60 -> "1 min", 90 -> "1:30", 30 -> "30 s" (botões dos ajustes)
  function rotTempo(t) {
    if (!t) return 'Sem tempo';
    if (t % 60 === 0) return (t / 60) + ' min';
    return t < 60 ? t + ' s' : Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }
  // Diminui a letra até o texto (um <span> dentro de "el") caber na largura.
  function encaixar(el, largura, maior, menor) {
    var f = maior, miolo = el.firstChild;
    el.style.fontSize = f + 'px';
    while (f > menor && miolo && miolo.offsetWidth > largura) { f -= 1; el.style.fontSize = f + 'px'; }
  }
  // Diminui a letra até a caixa toda caber na largura.
  function caber(el, largura, maior, menor) {
    if (!el || el.hidden) return;
    var f = maior;
    el.style.fontSize = f + 'px';
    while (f > menor && el.offsetWidth > largura) { f -= 1; el.style.fontSize = f + 'px'; }
  }
  function visivel(el) { return !!(el && el.offsetWidth); }

  // ------------------------------------------------------------ ajustes salvos
  var PREMIOS = [50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 2500, 3000, 5000, 10000];
  var SOBES = [0, 50, 100, 200, 500];
  var TEMPOS = [0, 30, 60, 90, 120, 180];
  // Rigor, em vezes a grossura do traço: "perto" = a que distância do meio da linha o dedo, andando
  // junto dela, está em cima dela; "limite" = quanto dá para andar em cima de uma linha sem perder
  // (pegar um pouquinho na linha, fechar um canto passando um tiquinho).
  var RIGORES = [
    { id: 'leve', nome: 'Leve', perto: 0.6, limite: 8,
      obs: 'Só conta quando a pessoa anda em cima de uma linha já feita por um pedaço grande.' },
    { id: 'normal', nome: 'Normal', perto: 0.8, limite: 5,
      obs: 'Pegar um pouquinho na linha pode. Andar em cima dela, correndo junto, é passar por cima.' },
    { id: 'rigido', nome: 'Rígido', perto: 0.9, limite: 3,
      obs: 'Andou um pedacinho em cima de uma linha já feita: já conta como passou por cima.' }
  ];
  var GUARDA = 'jogo-casa-3';
  // premio = quanto vale para a primeira pessoa; quem perde passa a vez e a próxima pessoa joga
  //   valendo "sobe" a mais, até "teto" (500, 600, ... 1.000); quem ganha volta para o começo
  // tempo = segundos para desenhar (120; 0 = sem tempo); umTraco = sem tirar o dedo da tela
  // ia = a IA confere se a casa tem tudo (false = quem grava confere)
  var cfg = { premio: 500, sobe: 100, teto: 1000, tempo: 120, umTraco: true, rigor: 'normal', ia: true, som: true };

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
      // a chave antiga (-2) é aproveitada, menos o traço: agora o padrão é sem tirar o dedo
      var salvo = JSON.parse(localStorage.getItem(GUARDA) || 'null'), velho = false;
      if (!salvo) { salvo = JSON.parse(localStorage.getItem('jogo-casa-2') || 'null'); velho = true; }
      if (salvo) for (var c in cfg) if (typeof salvo[c] === typeof cfg[c] && !(velho && c === 'umTraco')) cfg[c] = salvo[c];
    } catch (e) {}
    // Também dá para ajustar pelo endereço:
    // ?premio=500&sobe=100&teto=1000&tempo=120&dedo=1&rigor=normal&ia=1&som=1
    try {
      var q = new URLSearchParams(location.search), n;
      n = parseInt(q.get('premio'), 10); if (n > 0 && n <= 1000000) cfg.premio = n;
      n = parseInt(q.get('sobe'), 10); if (n >= 0 && n <= 1000000) cfg.sobe = n;
      n = parseInt(q.get('teto'), 10); if (n > 0 && n <= 100000000) cfg.teto = n;
      n = parseInt(q.get('tempo'), 10); if (n >= 0 && n <= 600) cfg.tempo = n;
      if (q.get('dedo') === '1' || q.get('dedo') === '0') cfg.umTraco = q.get('dedo') === '1';
      if (q.get('rigor')) cfg.rigor = q.get('rigor');
      if (q.get('ia') === '1' || q.get('ia') === '0') cfg.ia = q.get('ia') === '1';
      if (q.get('som') === '1' || q.get('som') === '0') cfg.som = q.get('som') === '1';
    } catch (e) {}
    if (!RIGORES.some(function (r) { return r.id === cfg.rigor; })) cfg.rigor = 'normal';
    normalizarEscada();
    cfg.tempo = limita(Math.round(cfg.tempo) || 0, 0, 600);
  })();

  function salvar() { try { localStorage.setItem(GUARDA, JSON.stringify(cfg)); } catch (e) {} }
  function rigorAtual() { return RIGORES.filter(function (r) { return r.id === cfg.rigor; })[0]; }

  // Degrau = em que ponto da escada a rodada está (0 = primeira pessoa). Fica na sessão da aba:
  // recarregar a página no meio da gravação não perde o valor.
  var degrau = 0, degrauAntes = 0;
  var valendo = cfg.premio;        // quanto vale a rodada que está na tela
  function assinatura() { return cfg.premio + '/' + cfg.sobe + '/' + cfg.teto; }
  function salvarDegrau() {
    try { sessionStorage.setItem('jogo-casa-escada', JSON.stringify({ s: assinatura(), d: degrau })); } catch (e) {}
  }
  (function () {
    try {
      var e = JSON.parse(sessionStorage.getItem('jogo-casa-escada') || 'null');
      if (e && e.s === assinatura()) degrau = limita(e.d | 0, 0, escada().length - 1);
    } catch (e) {}
  })();
  // Depois de mudar a escada, continua no mesmo valor (ou no maior abaixo dele).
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
      pronto: function () { nota(784, 0, 0.14, 'triangle', 0.25); nota(1047, 0.11, 0.24, 'triangle', 0.25); },
      // encostou ou cruzou uma linha (pode): um "plim" baixinho
      encosta: function () { nota(1568, 0, 0.09, 'sine', 0.1); nota(2093, 0.05, 0.12, 'sine', 0.07); },
      // passou por cima: buzina
      porCima: function () {
        ruido(0, 0.22, 0.2, 900);
        nota(196, 0, 0.62, 'sawtooth', 0.3, 120);
        nota(207, 0, 0.62, 'square', 0.16, 126);
      },
      vitoria: function () {
        [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { nota(f, i * 0.11, 0.3, 'triangle', 0.32); });
        [523, 659, 784, 1047].forEach(function (f) { nota(f, 0.8, 1.2, 'sine', 0.16); });
      },
      derrota: function () {
        [392, 370, 349, 311].forEach(function (f, i) {
          nota(f, i * 0.3, i === 3 ? 0.9 : 0.3, 'sawtooth', 0.16, i === 3 ? 290 : f * 0.97);
        });
      },
      // a IA conferindo: cada item que tem (sim) ou que faltou (nao)
      sim: function () { nota(988, 0, 0.12, 'triangle', 0.26); nota(1319, 0.08, 0.24, 'triangle', 0.26); },
      nao: function () { nota(233, 0, 0.34, 'square', 0.15, 156); },
      bip: function (alto) { nota(alto ? 1175 : 587, 0, alto ? 0.5 : 0.16, 'square', 0.16); },
      tic: function (forte) { nota(forte ? 1400 : 1000, 0, 0.05, 'square', forte ? 0.16 : 0.1); },
      alarme: function () { for (var i = 0; i < 3; i++) nota(880, i * 0.16, 0.12, 'square', 0.2); }
    };
  })();

  // ------------------------------------------------------------ palco: sempre deitado
  // O palco tem 1000 de altura e de 1333 a 2400 de largura, e é escalado para caber na
  // tela. Celular em pé: o palco gira 90 graus, então o jogo continua na horizontal.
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

  // Painel estreito à esquerda (uns 16% da largura) e a folha no resto, de cima a baixo: no celular
  // deitado a folha fica com quase toda a tela.
  function largPainel() { return parseFloat(palco.style.getPropertyValue('--pw')) || 340; }
  function arrumar() {
    if (!G.W) return;
    var pw = limita(Math.round(G.W * 0.16), 330, 400);
    palco.style.setProperty('--pw', pw + 'px');
    var x0 = 18 + pw + 22, x1 = G.W - 18;
    palco.style.setProperty('--cx', x0 + 'px');
    palco.style.setProperty('--cw', Math.round(x1 - x0) + 'px');
    caberBotoes();
    caberLista();
    mostrarPremio();
    ajustarTela();
  }

  // ------------------------------------------------------------ estado
  // inicio | contagem | desenhando | porcima | ia (a IA conferindo) | revelando (a resposta da IA,
  // item por item) | julgando (quem grava confere) | fim | revendo
  var estado = 'inicio';
  var resultado = null;       // valeu | faltou | porcima
  var rodada = 0;             // muda a cada jogo: cancela o que estiver agendado
  // A IA que confere: id = muda a cada pedido (cancela o anterior); ctl = para cancelar o pedido;
  // veredicto = o que ela respondeu; pendente = resposta que chegou com o jogo pausado; falhou = não
  // respondeu (quem grava confere); porIA = o resultado na tela veio dela; trocado = quem grava trocou
  var ia = { id: 0, ctl: null, veredicto: null, pendente: null, falhou: false, porIA: false, trocado: false };

  // ------------------------------------------------------------ a folha
  // O desenho fica em "unidades do desenho" (D), que são os px do palco no começo da rodada. Se a
  // tela mudar de tamanho no meio (o celular girou), o desenho é escalado para caber (V).
  var folha = $('folha'), tela = $('tela'), pincel = tela.getContext('2d');
  var D = { w: 1000, h: 800 };
  var V = { s: 1, ox: 0, oy: 0, k: 1, lw: 0, lh: 0, x: 0, y: 0 };
  var LW = 16;                     // grossura do traço (unidades do desenho)
  // Medidas da checagem, em unidades do desenho (vêm do rigor, em vezes LW; ver prepararFolha):
  // PERTO = em cima da linha (o dedo a menos disto do meio dela); SOLTO = mais longe que isto de
  // qualquer linha, zera a conta; LIMITE = quanto pode andar em cima de uma linha, junto com ela;
  // JANELA = pedaço do caminho usado para saber a direção (do dedo e das linhas).
  var PERTO = 13, SOLTO = 29, LIMITE = 80, JANELA = 16;
  var PASSO = 2;                   // passo da checagem
  var COS_JUNTO = 0.966;           // até uns 15 graus de diferença: "na direção da linha"
  var tracos = [];                 // [{ p: [x, y, x, y...], s: [comprimento até cada ponto], t: [ms...], cor: 0 | 1 (por cima) }]
  var atual = null;                // o traço sendo feito
  var dedoId = null;               // o ponteiro que está desenhando (os outros são ignorados)
  var T0 = 0;                      // quando começou a valer (para o "Rever")
  var marca = null;                // onde passou por cima { x, y }
  var TINTA = '#1b1d4d', VERMELHO = '#ff3b55';

  // Ajusta o canvas ao tamanho da folha (nítido na tela) e redesenha tudo.
  function ajustarTela() {
    var lw = folha.clientWidth, lh = folha.clientHeight;
    if (!lw || !lh) return;
    var q = $('quadro');
    var s = Math.min(lw / D.w, lh / D.h);
    var k = G.esc * (window.devicePixelRatio || 1);
    if (lw * lh * k * k > 12e6) k = Math.sqrt(12e6 / (lw * lh));
    var bw = Math.max(1, Math.round(lw * k)), bh = Math.max(1, Math.round(lh * k));
    if (tela.width !== bw || tela.height !== bh) { tela.width = bw; tela.height = bh; }
    V = { s: s, ox: (lw - D.w * s) / 2, oy: (lh - D.h * s) / 2, k: bw / lw, lw: lw, lh: lh,
      x: q.offsetLeft + q.clientLeft + folha.offsetLeft, y: q.offsetTop + q.clientTop + folha.offsetTop };
    if (replay) terminarRever();
    else { redesenhar(); posicionarMarca(); }
  }
  function prepararPincel() {
    pincel.setTransform(V.k * V.s, 0, 0, V.k * V.s, V.k * V.ox, V.k * V.oy);
    pincel.lineCap = 'round';
    pincel.lineJoin = 'round';
    pincel.lineWidth = LW;
  }
  function limparTela() {
    pincel.setTransform(1, 0, 0, 1, 0, 0);
    pincel.clearRect(0, 0, tela.width, tela.height);
    prepararPincel();
  }
  function desenharTraco(tr, ate, cor) {
    var p = tr.p, n = ate == null ? p.length / 2 : ate;
    if (n < 1) return;
    pincel.strokeStyle = pincel.fillStyle = cor || (tr.cor ? VERMELHO : TINTA);
    if (n === 1) {
      pincel.beginPath();
      pincel.arc(p[0], p[1], LW / 2, 0, Math.PI * 2);
      pincel.fill();
      return;
    }
    pincel.beginPath();
    pincel.moveTo(p[0], p[1]);
    for (var i = 1; i < n; i++) pincel.lineTo(p[2 * i], p[2 * i + 1]);
    pincel.stroke();
  }
  function redesenhar() {
    limparTela();
    for (var i = 0; i < tracos.length; i++) desenharTraco(tracos[i]);
  }
  // só o pedacinho novo (o traço é opaco e de ponta redonda, então emenda sem marca)
  function riscar(ax, ay, bx, by, cor) {
    pincel.strokeStyle = cor || TINTA;
    pincel.beginPath();
    pincel.moveTo(ax, ay);
    pincel.lineTo(bx, by);
    pincel.stroke();
  }

  // Ponto da tela (clientX, clientY) -> unidades do desenho, preso dentro da folha.
  function paraDesenho(X, Y) {
    var sx, sy;
    if (G.girar) { sx = (Y - G.ey - G.ox) / G.esc; sy = (G.ex + G.vw - G.oy - X) / G.esc; }
    else { sx = (X - G.ex - G.ox) / G.esc; sy = (Y - G.ey - G.oy) / G.esc; }
    var x = (sx - V.x - V.ox) / V.s, y = (sy - V.y - V.oy) / V.s, m = LW / 2;
    return { x: limita(x, m, D.w - m), y: limita(y, m, D.h - m) };
  }
  function naFolha(x, y) { return { x: V.ox + x * V.s, y: V.oy + y * V.s }; }

  // ------------------------------------------------------------ as linhas já feitas
  // Cada pedacinho guardado: [ax, ay, bx, by, ux, uy], com u = direção da linha ali (0, 0 num ponto).
  // A folha é dividida em baldes de BAL x BAL; cada pedaço entra em todo balde a menos de SOLTO dele,
  // então o balde do dedo já tem tudo o que pode estar perto.
  var BAL = 48;
  var segs = [], baldes = [], bcol = 0, blin = 0;
  function novaGrade() {
    bcol = Math.ceil(D.w / BAL) + 1;
    blin = Math.ceil(D.h / BAL) + 1;
    segs = [];
    baldes = new Array(bcol * blin);
  }
  // Um pedaço de linha: as pontas e a direção da linha ali, olhando para trás (u) e para a frente (v).
  function guardar(ax, ay, bx, by, u, v) {
    var k = segs.length, m = SOLTO;
    segs.push([ax, ay, bx, by, u[0], u[1], v[0], v[1]]);
    var i0 = Math.max(0, Math.floor((Math.min(ax, bx) - m) / BAL)), i1 = Math.min(bcol - 1, Math.floor((Math.max(ax, bx) + m) / BAL));
    var j0 = Math.max(0, Math.floor((Math.min(ay, by) - m) / BAL)), j1 = Math.min(blin - 1, Math.floor((Math.max(ay, by) + m) / BAL));
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      var c = j * bcol + i;
      if (baldes[c]) baldes[c].push(k); else baldes[c] = [k];
    }
  }
  function comprimentos(p) {
    var s = [0];
    for (var i = 2; i < p.length; i += 2) {
      var dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1];
      s.push(s[s.length - 1] + Math.sqrt(dx * dx + dy * dy));
    }
    return s;
  }
  var NADA = [0, 0];
  function unit(dx, dy) {
    var L = Math.sqrt(dx * dx + dy * dy);
    return L > 0.5 ? [dx / L, dy / L] : NADA;
  }
  // Direção da linha no pedaço i do traço: de uns JANELA/2 antes até o fim dele (para trás) e do
  // começo dele até uns JANELA/2 depois (para a frente). Numa linha reta as duas são iguais; num
  // canto, não (e aí o dedo não tem como seguir as duas: canto não conta como andar por cima).
  function direcoes(tr, i) {
    var p = tr.p, s = tr.s, n = s.length, a = i, b = i + 1;
    var meio = (s[i] + s[i + 1]) / 2, h = JANELA / 2;
    while (a > 0 && meio - s[a] < h) a--;
    while (b < n - 1 && s[b] - meio < h) b++;
    return [unit(p[2 * i + 2] - p[2 * a], p[2 * i + 3] - p[2 * a + 1]), unit(p[2 * b] - p[2 * i], p[2 * b + 1] - p[2 * i + 1])];
  }
  function guardarPedaco(tr, i) {
    var p = tr.p, d = direcoes(tr, i);
    guardar(p[2 * i], p[2 * i + 1], p[2 * i + 2], p[2 * i + 3], d[0], d[1]);
  }
  function guardarTraco(tr) {
    if (!tr.s || tr.s.length !== tr.p.length / 2) tr.s = comprimentos(tr.p);
    var n = tr.p.length / 2;
    if (n === 1) { guardar(tr.p[0], tr.p[1], tr.p[0], tr.p[1], NADA, NADA); return; }
    for (var i = 0; i < n - 1; i++) guardarPedaco(tr, i);
  }
  function refazerGrade() {
    novaGrade();
    for (var i = 0; i < tracos.length; i++) guardarTraco(tracos[i]);
  }
  // O que tem perto de (x, y): a distância até a linha mais perto (d) e se alguma linha a menos de
  // "raio" corre na direção (dx, dy), para um lado ou para o outro (junto). Só vale ao lado da linha:
  // chegando na ponta dela, de frente, ainda não é andar por cima.
  var olhado = { d: 0, junto: false };
  function olhar(x, y, dx, dy, raio) {
    var i = Math.floor(x / BAL), j = Math.floor(y / BAL), menor = Infinity, junto = false, r2 = raio * raio;
    var lista = i >= 0 && j >= 0 && i < bcol && j < blin ? baldes[j * bcol + i] : null;
    if (lista) for (var k = 0; k < lista.length; k++) {
      var sg = segs[lista[k]], ax = sg[0], ay = sg[1], ex = sg[2] - ax, ey = sg[3] - ay, L2 = ex * ex + ey * ey;
      var t0 = L2 ? ((x - ax) * ex + (y - ay) * ey) / L2 : 0;
      var t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0;
      var qx = ax + t * ex - x, qy = ay + t * ey - y, d2 = qx * qx + qy * qy;
      if (d2 < menor) menor = d2;
      if (!junto && d2 <= r2 && t0 > -0.01 && t0 < 1.01) {
        var c1 = dx * sg[4] + dy * sg[5], c2 = dx * sg[6] + dy * sg[7];
        if ((c1 >= COS_JUNTO && c2 >= COS_JUNTO) || (c1 <= -COS_JUNTO && c2 <= -COS_JUNTO)) junto = true;
      }
    }
    olhado.d = Math.sqrt(menor);
    olhado.junto = junto;
    return olhado;
  }

  // ------------------------------------------------------------ a checagem do traço
  // O pedaço logo atrás do dedo ainda não conta (o dedo está sempre em cima dele): um pedaço do
  // traço só é guardado quando o dedo já está a mais de SOLTO + MARGEM dele.
  var MARGEM = 6;
  // { px, py: até onde já checou; conta: quanto já andou por cima; cam: por onde andou por cima;
  //   encosta: está encostado numa linha; pend: pedaços do traço ainda não guardados }
  var chk = null;

  function iniciarChecagem(x, y) {
    chk = { px: x, py: y, conta: 0, cam: [], encosta: olhar(x, y, 0, 0, 0).d < PERTO, pend: [] };
  }
  // Direção do dedo: do ponto do traço uns JANELA atrás até (x, y). Pouco caminho ainda: sem direção.
  function direcaoDedo(x, y) {
    var p = atual.p, s = atual.s, n = s.length - 1, a = n;
    var sq = s[n] + Math.sqrt((x - p[2 * n]) * (x - p[2 * n]) + (y - p[2 * n + 1]) * (y - p[2 * n + 1]));
    while (a > 0 && sq - s[a] < JANELA) a--;
    if (sq - s[a] < JANELA * 0.6) return [0, 0];
    var dx = x - p[2 * a], dy = y - p[2 * a + 1], L = Math.sqrt(dx * dx + dy * dy);
    return L > 0.5 ? [dx / L, dy / L] : [0, 0];
  }
  // Anda do último ponto até (x, y) em passinhos, com o dedo indo na direção u. Soma só o caminho em
  // cima de uma linha e junto com ela; um pedaço fora (o dedo treme) não zera a conta, só sair de
  // perto de tudo (SOLTO). Devolve onde passou por cima (o meio do pedaço por cima), ou null.
  function checarAte(x, y, u) {
    var c = chk, vx = x - c.px, vy = y - c.py, dist = Math.sqrt(vx * vx + vy * vy);
    var n = Math.max(1, Math.ceil(dist / PASSO)), passo = dist / n;
    for (var k = 1; k <= n; k++) {
      var qx = c.px + vx * k / n, qy = c.py + vy * k / n;
      var o = olhar(qx, qy, u[0], u[1], PERTO);
      if (o.junto) {
        c.conta += passo;
        c.cam.push(qx, qy);
        if (c.conta > LIMITE) {
          c.px = qx;
          c.py = qy;
          var meio = Math.floor(c.cam.length / 4) * 2;
          return { x: c.cam[meio], y: c.cam[meio + 1] };
        }
      } else if (o.d > SOLTO) {
        c.conta = 0;
        c.cam = [];
      }
      // chegou numa linha (encostou ou vai cruzar): o círculo verde
      if (!c.encosta && o.d < PERTO) { c.encosta = true; encostou(qx, qy); }
      else if (c.encosta && o.d > SOLTO) c.encosta = false;
    }
    c.px = x;
    c.py = y;
    return null;
  }
  // Guarda os pedaços do traço que já ficaram longe do dedo.
  function marcarPendentes(x, y) {
    var p = atual.p, lim = SOLTO + MARGEM, lim2 = lim * lim, pend = chk.pend;
    for (var k = pend.length - 1; k >= 0; k--) {
      var i = pend[k], ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * i + 2], by = p[2 * i + 3];
      var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      var t = L2 ? ((x - ax) * dx + (y - ay) * dy) / L2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      var ex = ax + t * dx - x, ey = ay + t * dy - y;
      if (ex * ex + ey * ey >= lim2) { guardarPedaco(atual, i); pend.splice(k, 1); }
    }
  }

  // ------------------------------------------------------------ desenhar
  function agoraMs() { return Math.round(performance.now() - T0); }
  function comecarTraco(x, y) {
    atual = { p: [x, y], s: [0], t: [agoraMs()], cor: 0 };
    tracos.push(atual);
    $('quadro').classList.add('riscado');
    iniciarChecagem(x, y);
    prepararPincel();
    pincel.fillStyle = TINTA;
    pincel.beginPath();
    pincel.arc(x, y, LW / 2, 0, Math.PI * 2);
    pincel.fill();
  }
  function ponto(x, y) {
    var p = atual.p, n = p.length, dx = x - p[n - 2], dy = y - p[n - 1];
    atual.s.push(atual.s[atual.s.length - 1] + Math.sqrt(dx * dx + dy * dy));
    p.push(x, y);
    atual.t.push(agoraMs());
  }
  function moverTraco(x, y) {
    var p = atual.p, n = p.length, lx = p[n - 2], ly = p[n - 1];
    var dx = x - lx, dy = y - ly;
    if (dx * dx + dy * dy < 1) return;
    var onde = checarAte(x, y, direcaoDedo(x, y));
    if (onde) {
      // o traço para onde a conta passou do limite
      ponto(chk.px, chk.py);
      porCima(onde);
      return;
    }
    ponto(x, y);
    chk.pend.push(p.length / 2 - 2);
    riscar(lx, ly, x, y);
    marcarPendentes(x, y);
  }
  // Tirou o dedo (ou acabou o tempo): o traço é guardado todo. Devolve se o traço ficou.
  function fecharTraco() {
    var tr = atual, c = chk;
    atual = null;
    chk = null;
    largarDedo();
    if (!tr) return false;
    // sem tirar o dedo: um toquezinho à toa (menos de 30) não vale como o traço da pessoa
    if (cfg.umTraco && comprimento(tr) < 30) {
      tracos.pop();
      refazerGrade();
      redesenhar();
      if (!tracos.length) $('quadro').classList.remove('riscado');
      return false;
    }
    if (c) for (var k = 0; k < c.pend.length; k++) guardarPedaco(tr, c.pend[k]);
    if (tr.p.length === 2) guardar(tr.p[0], tr.p[1], tr.p[0], tr.p[1], NADA, NADA);
    return true;
  }
  function comprimento(tr) {
    var p = tr.p, s = 0;
    for (var i = 2; i < p.length; i += 2) s += Math.sqrt((p[i] - p[i - 2]) * (p[i] - p[i - 2]) + (p[i + 1] - p[i - 1]) * (p[i + 1] - p[i - 1]));
    return s;
  }
  function largarDedo() {
    var id = dedoId;
    dedoId = null;
    if (id !== null) { try { tela.releasePointerCapture(id); } catch (e) {} }
  }

  // Encostou ou cruzou (pode): um círculo verde que some (e um "plim" baixinho), no máximo a cada 1/4 de segundo.
  var ultimoToque = 0;
  function encostou(x, y) {
    var agora = performance.now();
    if (agora - ultimoToque < 250) return;
    ultimoToque = agora;
    var pt = naFolha(x, y), d = Math.max(56, LW * 4) * V.s;
    var el = cria('i', 'toque');
    el.style.cssText = 'left:' + pt.x + 'px;top:' + pt.y + 'px;width:' + d + 'px;height:' + d + 'px';
    $('marcas').appendChild(el);
    setTimeout(function () { el.remove(); }, 900);
    som.encosta();
  }
  // Onde passou por cima: o círculo vermelho.
  function posicionarMarca() {
    var el = $('anel');
    if (!marca || replay) { el.hidden = true; return; }
    var pt = naFolha(marca.x, marca.y), d = Math.max(96, LW * 6) * V.s;
    el.style.cssText = 'left:' + pt.x + 'px;top:' + pt.y + 'px;width:' + d + 'px;height:' + d + 'px';
    el.hidden = false;
  }

  // ------------------------------------------------------------ dedo na folha
  tela.addEventListener('pointerdown', function (e) {
    if (estado !== 'desenhando' || dedoId !== null || atual || !$('pausa').hidden) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    dedoId = e.pointerId;
    try { tela.setPointerCapture(e.pointerId); } catch (er) {}
    var q = paraDesenho(e.clientX, e.clientY);
    comecarTraco(q.x, q.y);
  });
  tela.addEventListener('pointermove', function (e) {
    if (e.pointerId !== dedoId || !atual) return;
    var lista = null;
    try { lista = e.getCoalescedEvents ? e.getCoalescedEvents() : null; } catch (er) { lista = null; }
    if (!lista || !lista.length) lista = [e];
    for (var i = 0; i < lista.length && atual; i++) {
      var q = paraDesenho(lista[i].clientX, lista[i].clientY);
      moverTraco(q.x, q.y);
    }
  });
  function soltou(e) {
    if (e.pointerId !== dedoId) return;
    var ficou = fecharTraco();
    if (estado !== 'desenhando') return;
    if (cfg.umTraco && ficou) acabou('tirou');
    else pintarPainel();
  }
  tela.addEventListener('pointerup', soltou);
  tela.addEventListener('pointercancel', soltou);
  tela.addEventListener('lostpointercapture', soltou);

  // ------------------------------------------------------------ painel
  function mostrarPremio(anima) {
    var el = $('premio'), b = el.querySelector('b'), t = reais(valendo), n = t.length;
    var ganhou = estado === 'fim' || estado === 'revendo' ? resultado === 'valeu' : false;
    var perdeu = (estado === 'fim' || estado === 'revendo' || estado === 'porcima') && !ganhou;
    el.className = 'premio' + (perdeu ? ' perdeu' : '');
    el.querySelector('span').textContent = ganhou ? 'Ganhou' : perdeu ? 'Perdeu' : 'Valendo';
    b.textContent = t;
    // a maior letra que cabe na largura do painel
    var f = n <= 6 ? 54 : n === 7 ? 50 : 46, max = largPainel() - 64;
    b.style.fontSize = f + 'px';
    while (f > 24 && b.offsetWidth > max) { f -= 2; b.style.fontSize = f + 'px'; }
    if (anima) {
      el.classList.remove('bate');
      void el.offsetWidth;
      el.classList.add('bate');
    }
  }
  function pintarPainel() {
    var a = $('acao');
    var modo = estado === 'julgando' ? 'julga' : estado === 'ia' || estado === 'revelando' ? 'ia'
      : estado === 'fim' || estado === 'revendo' || estado === 'porcima' ? 'fim' : 'desenho';
    a.className = 'acao ' + modo + (modo === 'desenho' && cfg.umTraco ? ' um' : '');
    $('pronto').disabled = !(estado === 'desenhando' && tracos.length);
    var extra = '';
    if ((estado === 'julgando' || estado === 'ia') && podeVoltar()) extra = 'voltar';
    else if (estado === 'revendo' && tracos.length) extra = 'rever';
    $('extra').className = 'extra' + (extra ? ' on' : '');
    $('voltar').hidden = extra !== 'voltar';
    $('rever').hidden = extra === 'voltar';
    // a lista: o que tem que ter; enquanto a IA confere, "A IA está conferindo"; depois, o que ela viu
    var marcada = !!(ia.veredicto && !ia.trocado && (estado === 'revelando' || estado === 'fim' || estado === 'revendo'));
    $('lista-tit').textContent = estado === 'ia' ? 'A IA está conferindo' : marcada ? 'A IA conferiu'
      : estado === 'julgando' ? 'Tem tudo?' : 'Tem que ter';
    $('lista').classList.toggle('julga', estado === 'julgando');
    $('lista').classList.toggle('ia', estado === 'ia');
    $('lista-nota').hidden = !(estado === 'julgando' && ia.falhou);
    $('lei-um').hidden = !cfg.umTraco;
    if (estado !== 'julgando') { $('faltou').classList.remove('chama'); $('valeu').classList.remove('chama'); }
    palco.classList.toggle('revendo', estado === 'revendo');
    palco.classList.toggle('conferindo', estado === 'ia');
    caberBotoes();
    caberLista();
  }
  // Diminui a letra até o texto (o <span>) e o ícone (k = ícone + espaço, em vezes a letra) caberem.
  function caberIcone(bt, largura, maior, menor, k) {
    var f = maior, sp = bt.querySelector('span');
    k = k || 1.3;
    bt.style.fontSize = f + 'px';
    while (f > menor && sp.offsetWidth + f * k > largura) { f -= 1; bt.style.fontSize = f + 'px'; }
  }
  // Painel estreito: os botões ao lado do de pausa ficam com o resto da largura; "Valeu!" (quando
  // quem grava confere) fica sozinho em cima, com a largura toda. Os textos longos vão em 2 linhas.
  function caberBotoes() {
    var pw = largPainel(), lado = pw - 64 - 12;
    if (visivel($('pronto'))) caberIcone($('pronto'), lado - 34, 44, 18);
    if (visivel($('solta'))) caberIcone($('solta'), lado - 34, 26, 14, 1.85);
    if (visivel($('espera'))) caberIcone($('espera'), lado - 34, 26, 14, 1.85);
    if (visivel($('faltou'))) caberIcone($('faltou'), lado - 34, 42, 18);
    if (visivel($('valeu'))) caberIcone($('valeu'), pw - 34, 46, 18);
    if (visivel($('voltar'))) caberIcone($('voltar'), pw - 28, 26, 14);
    if (visivel($('rever'))) caberIcone($('rever'), pw - 28, 26, 14);
    if (visivel($('proximo'))) encaixar($('proximo'), lado - 38, 40, 16);
  }
  function caberLista() {
    var l = $('lista');
    if (!visivel(l)) return;
    // o espaço do lado de cada item: a bolinha (ou o certo/errado da IA, que é maior)
    var larg = largPainel() - 50, itens = l.querySelectorAll('.itens li'), f = 46;
    function maior() {
      var m = 0;
      for (var i = 0; i < itens.length; i++) m = Math.max(m, itens[i].lastChild.offsetWidth + f * 1.3);
      return m;
    }
    for (var i = 0; i < itens.length; i++) itens[i].style.fontSize = f + 'px';
    while (f > 24 && maior() > larg) {
      f -= 2;
      for (var k = 0; k < itens.length; k++) itens[k].style.fontSize = f + 'px';
    }
  }

  // Carimbo no canto da folha: "Passou por cima!", "Sem passar por cima!", "Tempo!", "Valeu!" ou
  // "Faltou!" (texto fixo daqui mesmo; o <br> quebra em duas linhas).
  function carimbo(tipo, texto) {
    var s = $('selo');
    if (!tipo) { s.hidden = true; return; }
    s.className = 'selo ' + tipo + (texto.indexOf('<br>') >= 0 ? ' duas' : '');
    s.innerHTML = texto;
    s.hidden = false;
    s.style.animation = 'none';
    void s.offsetWidth;
    s.style.animation = '';
  }

  // ------------------------------------------------------------ tela inicial
  function prepararAbertura() {
    $('ini-valor').textContent = reais(valendo);
    var rt = $('regra-tempo');
    rt.hidden = !cfg.tempo;
    rt.lastChild.textContent = 'Só ' + textoTempo(cfg.tempo);
    $('regra-dedo').hidden = !cfg.umTraco;
    $('dica-dedo').hidden = !cfg.umTraco;
    ajustarTitulo();
  }
  function alturaDe(caixa) {
    var a = caixa.firstElementChild, b = caixa.lastElementChild;
    return b.offsetTop + b.offsetHeight - a.offsetTop;
  }
  function ajustarTitulo() {
    var t = $('titulo');
    if (!t || !G.W) return;
    // Sem desenho de exemplo: tudo no meio da tela e o título o maior possível. Os avisos ficam numa
    // linha só enquanto der (até 32 de letra); se não der, vão para a linha de baixo.
    var largura = G.W - 2 * 96, f = 170;
    caber($('regras'), largura, 40, 32);
    t.style.fontSize = f + 'px';
    while (f > 56 && (t.offsetWidth > largura || alturaDe(t.parentNode) > 900)) {
      f -= 4;
      t.style.fontSize = f + 'px';
    }
  }

  // ------------------------------------------------------------ relógio
  // Corre do "Valendo!" até a pessoa terminar. Acabou: toca o alarme, o desenho trava e quem
  // está gravando confere se a casa ficou completa.
  var rel = { resta: 0, antes: 0, anda: false, ativo: false, seg: -1 };

  function mostrarRelogio() {
    var el = $('relogio');
    if (!cfg.tempo || estado === 'revendo') { el.hidden = true; return; }
    var s = Math.max(0, Math.ceil(rel.resta)), longo = s >= 60;
    el.hidden = false;
    el.className = 'relogio' + (longo ? ' longo' : '') + (rel.ativo && s > 0 && s <= 10 ? ' aperto' : '') + (s === 0 ? ' zerado' : '') +
      ((estado === 'julgando' || estado === 'ia' || estado === 'revelando' || estado === 'porcima' || estado === 'fim') && s > 0 ? ' parado' : '');
    el.querySelector('b').textContent = longo ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : s;
    el.querySelector('span').textContent = longo ? 'min' : 'seg';
  }
  function ligarRelogio(sim) {
    rel.anda = !!sim && rel.ativo && rel.resta > 0 && estado === 'desenhando' &&
      doc.visibilityState !== 'hidden' && $('pausa').hidden;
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
      rel.resta = 0;
      pararRelogio();
      som.alarme();
      if (estado === 'desenhando') { fecharTraco(); acabou('tempo'); }
    }
  }, 100);

  // ------------------------------------------------------------ começar
  function prepararFolha() {
    var lw = folha.clientWidth, lh = folha.clientHeight;
    D = { w: Math.max(200, Math.round(lw)), h: Math.max(200, Math.round(lh)) };
    // traço com uns 7 px na tela (no notebook, no mínimo 12 do palco)
    LW = Math.round(Math.max(12, 7 / (G.esc || 1)) * 2) / 2;
    var rg = rigorAtual();
    PERTO = LW * rg.perto;
    SOLTO = PERTO + LW;
    LIMITE = LW * rg.limite;
    JANELA = LW;
    novaGrade();
    tracos = [];
    atual = null;
    chk = null;
    marca = null;
    ajustarTela();
  }
  function comecar() {
    if (estado !== 'inicio') return;
    som.acorda();
    manterAcesa();
    prepararIA();
    var r = ++rodada;
    estado = 'contagem';
    resultado = null;
    $('inicio').classList.add('saiu');
    palco.classList.remove('inicio');
    prepararFolha();
    $('quadro').classList.remove('riscado');
    carimbo(null);
    rel.resta = cfg.tempo;
    rel.seg = -1;
    rel.ativo = false;
    mostrarRelogio();
    mostrarPremio();
    pintarPainel();
    espera(450)
      .then(function () { return cfg.tempo > 0 && r === rodada ? contagem(r) : null; })
      .then(function () { if (r === rodada && estado === 'contagem') largada(); });
  }

  // 3, 2, 1, Valendo! (só quando tem tempo: o relógio começa a correr junto)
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

  function largada() {
    estado = 'desenhando';
    T0 = performance.now();
    rel.resta = cfg.tempo;
    rel.seg = -1;
    rel.ativo = cfg.tempo > 0;
    mostrarRelogio();
    ligarRelogio(true);
    pintarPainel();
  }

  // ------------------------------------------------------------ fim do desenho
  // Passou por cima: para na hora. Terminou sem passar por cima (Pronto, tirou o dedo ou acabou o
  // tempo): a IA confere se tem telhado, porta e 2 janelas (ou quem grava, se ela não responder).
  function porCima(pt) {
    atual.cor = 1;
    var c = chk;
    atual = null;
    chk = null;
    largarDedo();
    if (c) c.pend.length = 0;
    estado = 'porcima';
    resultado = 'porcima';
    pararRelogio();
    marca = { x: pt.x, y: pt.y };
    redesenhar();
    posicionarMarca();
    carimbo('no', 'Passou<br>por cima!');
    som.porCima();
    vibra([140, 70, 140]);
    mostrarPremio(true);
    pintarPainel();
    var r = rodada;
    setTimeout(function () { if (r === rodada && estado === 'porcima') fim('porcima'); }, 1800);
  }
  function acabou(motivo) {
    if (estado !== 'desenhando') return;
    if (atual) fecharTraco();
    rel.anda = false;
    rel.ativo = false;
    carimbo(motivo === 'tempo' ? 'tempo' : 'ok', motivo === 'tempo' ? 'Tempo!' : 'Sem passar<br>por cima!');
    if (motivo === 'tempo') vibra([80, 60, 80]);
    else { som.pronto(); vibra(40); }
    if (cfg.ia) { conferirComIA(); return; }
    paraQuemGrava(false);
  }
  // Quem grava confere: "Faltou" ou "Valeu!" (falhou = a IA não respondeu).
  function paraQuemGrava(falhou) {
    estado = 'julgando';
    ia.falhou = !!falhou;
    mostrarRelogio();
    $('faltou').classList.add('chama');
    $('valeu').classList.add('chama');
    pintarPainel();
  }
  function podeVoltar() { return !cfg.umTraco && (!cfg.tempo || rel.resta > 0); }
  function voltarADesenhar() {
    if ((estado !== 'julgando' && estado !== 'ia') || !podeVoltar() || !$('pausa').hidden) return;
    cancelarIA();
    estado = 'desenhando';
    carimbo(null);
    rel.ativo = cfg.tempo > 0;
    rel.seg = -1;
    mostrarRelogio();
    ligarRelogio(true);
    pintarPainel();
  }
  // Quem grava decide (também enquanto a IA confere: no notebook, V ou X).
  function julgar(valeu) {
    if ((estado !== 'julgando' && estado !== 'ia') || !$('pausa').hidden) return;
    cancelarIA();
    ia.porIA = false;
    fim(valeu ? 'valeu' : 'faltou');
  }

  // ------------------------------------------------------------ a IA confere
  // O desenho vira uma imagem (fundo branco, só a parte desenhada, até 1000 px) e vai para a IA, que
  // diz se tem telhado, porta e quantas janelas. A resposta aparece na lista, item por item, e então o
  // resultado. Se ela não responder em uns 30 segundos (ou der erro), quem grava confere.
  function imagemDoDesenho() {
    if (!tracos.length) return null;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    tracos.forEach(function (tr) {
      for (var i = 0; i < tr.p.length; i += 2) {
        if (tr.p[i] < x0) x0 = tr.p[i];
        if (tr.p[i] > x1) x1 = tr.p[i];
        if (tr.p[i + 1] < y0) y0 = tr.p[i + 1];
        if (tr.p[i + 1] > y1) y1 = tr.p[i + 1];
      }
    });
    var m = LW * 2;
    x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m);
    x1 = Math.min(D.w, x1 + m); y1 = Math.min(D.h, y1 + m);
    var bw = Math.max(x1 - x0, LW * 8), bh = Math.max(y1 - y0, LW * 8);
    var k = Math.min(1000 / Math.max(bw, bh), 2);
    var c = doc.createElement('canvas');
    c.width = Math.max(64, Math.round(bw * k));
    c.height = Math.max(64, Math.round(bh * k));
    var g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(LW, 4 / k);
    g.strokeStyle = g.fillStyle = '#16183a';
    tracos.forEach(function (tr) {
      var p = tr.p;
      g.beginPath();
      if (p.length === 2) { g.arc(p[0], p[1], g.lineWidth / 2, 0, Math.PI * 2); g.fill(); return; }
      g.moveTo(p[0], p[1]);
      for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      g.stroke();
    });
    return { png: c.toDataURL('image/png').split(',')[1], w: c.width, h: c.height };
  }
  function blobDe(b64) {
    var s = atob(b64), u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return new Blob([u], { type: 'image/png' });
  }
  // Pergunta para a IA: a função da página de teste (window.JOGO_CASA_IA), ou a API do portal.
  // O "signal" cancela o pedido quando quem grava decide antes (ou a IA demora demais).
  function pedirIA(img) {
    var gancho = window.JOGO_CASA_IA;
    var ctl = window.AbortController ? new AbortController() : null;
    ia.ctl = ctl;
    if (gancho && typeof gancho.julgar === 'function') {
      return Promise.resolve().then(function () {
        return gancho.julgar({ png: img.png, blob: blobDe(img.png), umTraco: cfg.umTraco, signal: ctl ? ctl.signal : null });
      });
    }
    return fetch('/api/jogos/casa/julgar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imagem: img.png, umTraco: cfg.umTraco }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }
  // A resposta tem que ter telhado e porta (sim ou não) e o número de janelas.
  function lerVeredicto(v) {
    if (!v || typeof v !== 'object' || typeof v.telhado !== 'boolean' || typeof v.porta !== 'boolean') return null;
    var j = Number(v.janelas);
    if (!isFinite(j)) return null;
    return { telhado: v.telhado, porta: v.porta, janelas: Math.max(0, Math.round(j)), descricao: String(v.descricao || '') };
  }
  // A versão de teste pede a permissão de usar o Claude logo ao abrir (ou ao ligar a IA nos ajustes),
  // e não no fim do primeiro desenho, na frente da câmera. Ela mesma só pergunta uma vez.
  function prepararIA() {
    var g = window.JOGO_CASA_IA;
    if (cfg.ia && g && typeof g.preparar === 'function') { try { g.preparar(); } catch (e) {} }
  }
  function cancelarIA() {
    ia.id++;
    ia.pendente = null;
    if (ia.ctl) { try { ia.ctl.abort(); } catch (e) {} }
    ia.ctl = null;
  }
  function conferirComIA() {
    estado = 'ia';
    ia.veredicto = null;
    ia.trocado = false;
    var id = ++ia.id;
    ia.pendente = null;
    mostrarRelogio();
    pintarPainel();
    // acabou o tempo com a folha em branco: não tem o que conferir
    if (!tracos.length) { ia.porIA = false; fim('faltou'); return; }
    var img = null;
    try { img = imagemDoDesenho(); } catch (e) { img = null; }
    if (!img) { paraQuemGrava(true); return; }
    var feito = false;
    function falhou() {
      if (feito || id !== ia.id || estado !== 'ia') return;
      feito = true;
      cancelarIA();
      paraQuemGrava(true);
    }
    // a página de teste pergunta ao Claude direto do navegador (pode demorar um pouco mais)
    var timer = setTimeout(falhou, window.JOGO_CASA_IA ? 45000 : 32000);
    pedirIA(img).then(function (v) {
      clearTimeout(timer);
      if (feito || id !== ia.id || estado !== 'ia') return;
      v = lerVeredicto(v);
      if (!v) { falhou(); return; }
      feito = true;
      ia.ctl = null;
      // com o jogo pausado, a resposta espera o "Continuar"
      if (!$('pausa').hidden) { ia.pendente = v; return; }
      revelar(v);
    }, function () {
      clearTimeout(timer);
      falhou();
    });
  }
  function itensOk(v) { return [v.telhado, v.porta, v.janelas >= 2]; }
  // Marca cada item da lista: certo (tem) ou errado (faltou). Sem janelas suficientes, o item diz
  // quantas a IA achou.
  function marcarItem(li, i, v) {
    var ok = itensOk(v)[i];
    if (i === 2 && !ok) li.lastChild.textContent = v.janelas === 1 ? 'Só 1 janela' : 'Sem janela';
    li.classList.remove('sim', 'nao');
    li.classList.add(ok ? 'sim' : 'nao');
  }
  function marcarLista(v) {
    var itens = $('lista').querySelectorAll('.itens li');
    for (var i = 0; i < itens.length; i++) marcarItem(itens[i], i, v);
    caberLista();
  }
  function limparLista() {
    var itens = $('lista').querySelectorAll('.itens li');
    for (var i = 0; i < itens.length; i++) itens[i].classList.remove('sim', 'nao');
    if (itens[2]) itens[2].lastChild.textContent = '2 janelas';
    caberLista();
  }
  // A resposta da IA, item por item (com som), e então o resultado.
  function revelar(v) {
    estado = 'revelando';
    ia.veredicto = v;
    ia.porIA = true;
    pintarPainel();
    var itens = $('lista').querySelectorAll('.itens li'), ok = itensOk(v), r = rodada, i = 0;
    (function proximo() {
      if (r !== rodada || estado !== 'revelando') return;
      if (i < itens.length) {
        marcarItem(itens[i], i, v);
        caberLista();
        if (ok[i]) som.sim(); else som.nao();
        i++;
        setTimeout(proximo, 560);
        return;
      }
      setTimeout(function () {
        if (r === rodada && estado === 'revelando') fim(ok[0] && ok[1] && ok[2] ? 'valeu' : 'faltou');
      }, 600);
    })();
  }
  // "Faltou a porta", "Faltaram o telhado e uma janela"...
  function textoFaltas(v) {
    var f = [];
    if (!v.telhado) f.push('o telhado');
    if (!v.porta) f.push('a porta');
    if (v.janelas < 2) f.push(v.janelas === 1 ? 'uma janela' : 'as janelas');
    if (!f.length) return '';
    var plural = f.length > 1 || f[0] === 'as janelas';
    return (plural ? 'Faltaram ' : 'Faltou ') + (f.length === 1 ? f[0] : f.slice(0, -1).join(', ') + ' e ' + f[f.length - 1]);
  }
  // A IA errou: quem grava troca o resultado (e a escada do prêmio acompanha). Tocar de novo volta.
  function trocarResultado() {
    if (estado !== 'fim' || !ia.porIA || (resultado !== 'valeu' && resultado !== 'faltou')) return;
    $('confete').innerHTML = '';
    degrau = degrauAntes;
    ia.trocado = !ia.trocado;
    if (ia.trocado) limparLista(); else if (ia.veredicto) marcarLista(ia.veredicto);
    fim(resultado === 'valeu' ? 'faltou' : 'valeu');
  }

  // ------------------------------------------------------------ resultado
  function fim(tipo) {
    estado = 'fim';
    resultado = tipo;
    pararRelogio();
    var ganhou = tipo === 'valeu';
    // Quem ganha zera a escada; quem perde passa a vez e a próxima pessoa joga valendo o degrau de
    // cima (parado no teto). "Apagar o último traço" desfaz isto.
    var e = escada();
    degrauAntes = degrau;
    degrau = ganhou ? 0 : Math.min(degrau + 1, e.length - 1);
    salvarDegrau();
    var card = $('resultado').firstChild, titulo = $('res-titulo');
    // a IA deu o resultado (e quem grava não trocou): diz o que ela achou ou o que faltou
    var daIA = ia.porIA && !ia.trocado && ia.veredicto && tipo !== 'porcima';
    card.className = 'cartao res ' + (ganhou ? 'ganhou' : 'perdeu');
    $('res-acima').textContent = ganhou ? 'Casa completa!' : tipo === 'porcima' ? 'Passou por cima!'
      : daIA && textoFaltas(ia.veredicto) ? textoFaltas(ia.veredicto) + '!' : 'Faltou coisa!';
    titulo.innerHTML = ganhou ? 'Ganhou <span class="tag">' + reais(valendo) + '</span>' : 'Não foi dessa vez';
    $('res-abaixo').textContent = ganhou ? (daIA ? 'A IA achou telhado, porta e 2 janelas' : 'Sem passar por cima de nenhuma linha')
      : tipo === 'porcima' ? 'Pode cruzar, mas não pode passar por cima' : 'Tem que ter telhado, porta e 2 janelas';
    $('res-prox').hidden = ganhou || e.length < 2;
    $('res-prox').lastChild.textContent = reais(e[degrau]);
    $('desfazer').hidden = tipo !== 'porcima';
    // a IA errou: quem grava troca o resultado (e pode voltar atrás)
    var tr = $('trocar');
    tr.hidden = !(ia.porIA && tipo !== 'porcima');
    tr.textContent = ia.trocado ? 'Voltar para o que a IA disse' : 'A IA errou? Trocar para ' + (ganhou ? 'Faltou' : 'Valeu!');
    $('resultado').hidden = false;
    var f = ganhou ? 112 : 92;
    titulo.style.fontSize = f + 'px';
    while (f > 48 && card.offsetWidth > G.W - 90) { f -= 6; titulo.style.fontSize = f + 'px'; }
    mostrarPremio(ganhou);
    pintarPainel();
    if (ganhou) {
      som.vitoria();
      confete(150);
      vibra([60, 60, 60, 60, 200]);
    } else {
      som.derrota();
    }
  }

  // Depois do resultado: o desenho na folha, com o "Rever" (o desenho de novo, do jeito que foi feito).
  function verDesenho() {
    $('resultado').hidden = true;
    estado = 'revendo';
    if (resultado === 'valeu') carimbo('ok', 'Valeu!');
    else if (resultado === 'faltou') carimbo('no', 'Faltou!');
    pintarPainel();
    mostrarRelogio();
  }

  var replay = 0;
  function pararRever() {
    if (replay > 0 && window.cancelAnimationFrame) cancelAnimationFrame(replay);
    replay = 0;
  }
  // fim da reprise (ou ela foi interrompida): o desenho inteiro, a marca e o carimbo
  function terminarRever() {
    pararRever();
    redesenhar();
    posicionarMarca();
    if (resultado === 'porcima') carimbo('no', 'Passou<br>por cima!');
    else if (resultado === 'valeu') carimbo('ok', 'Valeu!');
    else if (resultado === 'faltou') carimbo('no', 'Faltou!');
  }
  function rever() {
    if (estado !== 'revendo' || !tracos.length || !window.requestAnimationFrame) return;
    pararRever();
    // o tempo de cada ponto, com as pausas longas encurtadas; tudo em no máximo uns 7 segundos
    var seq = [], at = 0, ult = null;
    tracos.forEach(function (tr, k) {
      for (var i = 0; i < tr.t.length; i++) {
        var dt = ult === null ? 0 : Math.max(0, tr.t[i] - ult);
        at += i === 0 ? Math.min(dt, 350) : Math.min(dt, 120);
        ult = tr.t[i];
        seq.push(k, i, at);
      }
    });
    var vel = Math.max(1, at / 7000), t0 = 0, n = 0, total = seq.length / 3;
    replay = -1;
    posicionarMarca();
    carimbo(null);
    limparTela();
    function passo(agora) {
      if (estado !== 'revendo') { replay = 0; return; }
      if (!t0) t0 = agora;
      var tt = (agora - t0) * vel;
      prepararPincel();
      while (n < total && seq[3 * n + 2] <= tt) {
        var tr = tracos[seq[3 * n]], i = seq[3 * n + 1], p = tr.p, cor = tr.cor ? VERMELHO : TINTA;
        if (i === 0) {
          pincel.fillStyle = cor;
          pincel.beginPath();
          pincel.arc(p[0], p[1], LW / 2, 0, Math.PI * 2);
          pincel.fill();
        } else {
          riscar(p[2 * i - 2], p[2 * i - 1], p[2 * i], p[2 * i + 1], cor);
        }
        n++;
      }
      if (n < total) { replay = requestAnimationFrame(passo); return; }
      terminarRever();
      if (resultado === 'porcima') som.porCima();
      else if (resultado === 'valeu') som.pronto();
    }
    replay = requestAnimationFrame(passo);
  }

  // Passou por cima sem querer (o dedo escorregou, por exemplo): apaga o último traço e volta a
  // valer, com o mesmo prêmio.
  function desfazer() {
    if (estado !== 'fim' || resultado !== 'porcima') return;
    $('resultado').hidden = true;
    $('confete').innerHTML = '';
    degrau = degrauAntes;
    salvarDegrau();
    tracos.pop();
    refazerGrade();
    marca = null;
    redesenhar();
    posicionarMarca();
    carimbo(null);
    if (!tracos.length) $('quadro').classList.remove('riscado');
    estado = 'desenhando';
    resultado = null;
    mostrarPremio();
    if (cfg.tempo && rel.resta <= 0) { acabou('tempo'); return; }
    rel.ativo = cfg.tempo > 0;
    rel.seg = -1;
    mostrarRelogio();
    ligarRelogio(true);
    pintarPainel();
  }

  function novoJogo() {
    rodada++;
    pararRever();
    cancelarIA();
    ia.veredicto = null;
    ia.falhou = false;
    ia.porIA = false;
    ia.trocado = false;
    limparLista();
    estado = 'inicio';
    resultado = null;
    rel.anda = false;
    rel.ativo = false;
    largarDedo();
    atual = null;
    chk = null;
    tracos = [];
    marca = null;
    ['resultado', 'pausa', 'contagem'].forEach(function (id) { $(id).hidden = true; });
    $('confete').innerHTML = '';
    $('marcas').querySelectorAll('.toque').forEach(function (e) { e.remove(); });
    limparTela();
    posicionarMarca();
    carimbo(null);
    $('quadro').classList.remove('riscado');
    // o valor desta pessoa: o degrau atual da escada
    var e = escada();
    degrau = limita(degrau, 0, e.length - 1);
    valendo = e[degrau];
    rel.resta = cfg.tempo;
    mostrarRelogio();
    mostrarPremio();
    pintarPainel();
    prepararAbertura();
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

  // ------------------------------------------------------------ ajustes
  function pintarAjustes() {
    $('pr-valor').textContent = reais(cfg.premio);
    var e = escada();
    $('teto-valor').textContent = cfg.sobe > 0 ? reais(cfg.teto) : '—';
    $('teto-passo').classList.toggle('off', !(cfg.sobe > 0));
    $('sobe-obs').textContent = e.length > 1
      ? 'Quem perde passa a vez: a próxima pessoa joga valendo ' + reais(cfg.sobe) + ' a mais, até ' + reais(e[e.length - 1]) + '. Quem ganha volta para ' + reais(cfg.premio) + '.'
      : 'O prêmio fica igual para todo mundo.';
    $('agoras').innerHTML = e.map(function (v, i) {
      return '<button type="button" class="chip" data-degrau="' + i + '">' + milhar(v) + '</button>';
    }).join('');
    $('agora-obs').textContent = 'Valendo agora: ' + reais(e[degrau]) + (e.length > 1 ? '. Toque em outro valor para mudar.' : '.');
    var chips = $('ajustes').querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i], on = false;
      if (c.hasAttribute('data-tempo')) on = +c.getAttribute('data-tempo') === cfg.tempo;
      else if (c.hasAttribute('data-um')) on = (c.getAttribute('data-um') === '1') === cfg.umTraco;
      else if (c.hasAttribute('data-rigor')) on = c.getAttribute('data-rigor') === cfg.rigor;
      else if (c.hasAttribute('data-ia')) on = (c.getAttribute('data-ia') === '1') === cfg.ia;
      else if (c.hasAttribute('data-som')) on = (c.getAttribute('data-som') === '1') === cfg.som;
      else if (c.hasAttribute('data-sobe')) on = +c.getAttribute('data-sobe') === cfg.sobe;
      else if (c.hasAttribute('data-degrau')) on = +c.getAttribute('data-degrau') === degrau;
      c.classList.toggle('on', on);
    }
    $('tempo-obs').textContent = cfg.tempo
      ? 'A pessoa tem ' + textoTempo(cfg.tempo) + ' para desenhar. Quando acaba, toca o alarme e ' + (cfg.ia ? 'a IA confere o desenho.' : 'você confere o desenho.')
      : 'Sem relógio: a pessoa desenha no tempo dela.';
    $('traco-obs').textContent = cfg.umTraco
      ? 'A casa tem que sair de um traço só: tirou o dedo da tela, acabou.'
      : 'Pode tirar o dedo da tela quantas vezes quiser. Quando terminar, toca em Pronto.';
    $('rigor-obs').textContent = rigorAtual().obs + ' Cruzar e encostar sempre pode.';
    $('juiz-obs').textContent = cfg.ia
      ? 'Quando a pessoa termina, a IA olha o desenho e diz se tem telhado, porta e 2 janelas. Se ela errar, dá para trocar o resultado. Se ela não responder, você confere.'
      : 'Quando a pessoa termina, você confere o desenho: Faltou ou Valeu!';
    $('som-btn').textContent = 'Som: ' + (cfg.som ? 'ligado' : 'desligado');
  }

  $('tempos').innerHTML = TEMPOS.map(function (t) {
    return '<button type="button" class="chip" data-tempo="' + t + '">' + rotTempo(t) + '</button>';
  }).join('');
  $('tracos').innerHTML = '<button type="button" class="chip" data-um="0">Pode tirar o dedo</button><button type="button" class="chip" data-um="1">Sem tirar o dedo</button>';
  $('rigores').innerHTML = RIGORES.map(function (r) { return '<button type="button" class="chip" data-rigor="' + r.id + '">' + r.nome + '</button>'; }).join('');
  $('juizes').innerHTML = '<button type="button" class="chip" data-ia="1">A IA</button><button type="button" class="chip" data-ia="0">Você</button>';
  $('sons').innerHTML = '<button type="button" class="chip" data-som="1">Ligado</button><button type="button" class="chip" data-som="0">Desligado</button>';
  $('sobes').innerHTML = SOBES.map(function (v) {
    return '<button type="button" class="chip" data-sobe="' + v + '">' + (v ? '+' + milhar(v) : 'Não sobe') + '</button>';
  }).join('');

  function trocarAba(nome) {
    var abas = $('ajustes').querySelectorAll('.aba');
    for (var i = 0; i < abas.length; i++) abas[i].classList.toggle('on', abas[i].getAttribute('data-aba') === nome);
    $('painel-jogo').classList.toggle('fora', nome === 'premio');
    $('painel-premio').classList.toggle('fora', nome !== 'premio');
  }

  $('ajustes').addEventListener('click', function (e) {
    var c = e.target.closest ? e.target.closest('button') : null;
    if (!c) return;
    var i, op;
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
    else if (c.hasAttribute('data-tempo')) cfg.tempo = +c.getAttribute('data-tempo');
    else if (c.hasAttribute('data-um')) cfg.umTraco = c.getAttribute('data-um') === '1';
    else if (c.hasAttribute('data-rigor')) cfg.rigor = c.getAttribute('data-rigor');
    else if (c.hasAttribute('data-ia')) { cfg.ia = c.getAttribute('data-ia') === '1'; prepararIA(); }
    else if (c.hasAttribute('data-som')) { cfg.som = c.getAttribute('data-som') === '1'; if (cfg.som) som.pronto(); }
    else if (c.id === 'fechar-ajustes') { $('ajustes').hidden = true; return; }
    else return;
    if (mexeu) {
      normalizarEscada();
      if (mexeu === 'zera') degrau = 0; else if (mexeu === 'mantem') manterValor(valorAntes);
      salvarDegrau();
    }
    salvar();
    if (estado === 'inicio') {
      valendo = escada()[degrau];
      rel.resta = cfg.tempo;
      mostrarRelogio();
      mostrarPremio();
      pintarPainel();
      prepararAbertura();
    }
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
  $('abrir-ajustes').addEventListener('click', function () { pintarAjustes(); $('ajustes').hidden = false; });
  $('cheia-ini').addEventListener('click', telaCheia);
  $('cheia-btn').addEventListener('click', telaCheia);
  $('pronto').addEventListener('click', function () { if (tracos.length && $('pausa').hidden) acabou('pronto'); });
  $('faltou').addEventListener('click', function () { julgar(false); });
  $('valeu').addEventListener('click', function () { julgar(true); });
  $('voltar').addEventListener('click', voltarADesenhar);
  $('rever').addEventListener('click', rever);
  $('proximo').addEventListener('click', novoJogo);
  $('ver').addEventListener('click', verDesenho);
  $('denovo').addEventListener('click', novoJogo);
  $('desfazer').addEventListener('click', desfazer);
  $('trocar').addEventListener('click', trocarResultado);
  $('recomecar').addEventListener('click', novoJogo);
  $('menu-btn').addEventListener('click', function () {
    if (estado === 'contagem' || estado === 'porcima' || estado === 'revelando' || estado === 'fim' || atual) return;
    rel.anda = false;
    pintarAjustes();
    $('sem-ia').hidden = estado !== 'ia';
    $('pausa').hidden = false;
  });
  $('continuar').addEventListener('click', function () {
    $('pausa').hidden = true;
    // a resposta da IA chegou com o jogo pausado: mostra agora
    if (estado === 'ia' && ia.pendente) { var v = ia.pendente; ia.pendente = null; revelar(v); return; }
    ligarRelogio(true);
  });
  // A IA está demorando (ou a internet caiu): quem grava confere.
  $('sem-ia').addEventListener('click', function () {
    $('pausa').hidden = true;
    if (estado !== 'ia') return;
    cancelarIA();
    paraQuemGrava(false);
  });
  $('som-btn').addEventListener('click', function () {
    cfg.som = !cfg.som;
    salvar();
    pintarAjustes();
    if (cfg.som) som.pronto();
  });

  // No notebook: Enter = começar / pronto / próxima pessoa, V = valeu, X = faltou (também enquanto a
  // IA confere: vale o que quem grava disser), F = tela cheia.
  doc.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'f' || k === 'F') { telaCheia(); return; }
    if (!$('ajustes').hidden || !$('pausa').hidden || !$('resultado').hidden) return;
    if (k === 'v' || k === 'V') julgar(true);
    else if (k === 'x' || k === 'X') julgar(false);
    else if (k === 'Enter' && !(e.target && e.target.tagName === 'BUTTON')) {
      e.preventDefault();
      if (estado === 'inicio') comecar();
      else if (estado === 'desenhando' && tracos.length && !atual) acabou('pronto');
      else if (estado === 'revendo') novoJogo();
    }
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

  // Para os testes: o desenho, as medidas e o prêmio, lidos de fora.
  window.JOGO_CASA = {
    estado: function () { return estado; },
    tracos: function () { return tracos; },
    medidas: function () { return { LW: LW, PERTO: PERTO, SOLTO: SOLTO, LIMITE: LIMITE, D: D, V: V, G: G }; },
    valendo: function () { return valendo; },
    degrau: function () { return degrau; },
    marca: function () { return marca; },
    ia: function () { return { veredicto: ia.veredicto, falhou: ia.falhou, porIA: ia.porIA, trocado: ia.trocado }; },
    imagem: function () { return imagemDoDesenho(); }
  };

  // ------------------------------------------------------------ partida
  medir();
  novoJogo();
  palco.classList.add('pronto');
  prepararIA();
})();
`;
