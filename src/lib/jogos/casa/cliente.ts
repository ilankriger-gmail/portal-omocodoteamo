// Script do jogo da casa (roda no navegador). Fica como texto porque a página é servida como HTML
// puro, fora do React. Regras para editar: nada de crase nem de "${" aqui dentro, porque o arquivo
// todo é um template string. Som, confete, tela cheia, relógio e o palco que gira no celular em pé
// são os mesmos dos outros jogos (src/lib/jogos/objetos/cliente.ts).
//
// Como o jogo sabe se cruzou: cada linha já feita ocupa uma faixa na folha (tudo a menos de EPS do
// risco, numa grade de casinhas de 2 x 2). Quando o dedo entra numa faixa, o jogo guarda o último
// ponto livre antes de entrar; quando sai, vê se dá para ir de um ponto livre ao outro sem passar por
// nenhuma linha, olhando só a vizinhança. Deu: só encostou (voltou do mesmo lado ou contornou a
// ponta da linha). Não deu: passou para o outro lado, cruzou. EPS é a grossura do traço (no rigor
// normal), então passar um tiquinho do outro lado ainda conta como encostar.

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
  var VALORES = [50, 100, 200, 300, 500, 1000, 2000, 5000];
  var TEMPOS = [0, 30, 60, 90, 120];
  // Rigor: quanto a linha pode passar do outro lado e ainda contar como "encostou"
  // (folga = vezes a grossura do traço).
  var RIGORES = [
    { id: 'leve', nome: 'Leve', folga: 1.5, obs: 'Só conta como cruzou se a linha passar bem para o outro lado.' },
    { id: 'normal', nome: 'Normal', folga: 1, obs: 'Passou para o outro lado mais que a grossura do traço: cruzou.' },
    { id: 'rigido', nome: 'Rígido', folga: 0.6, obs: 'Passou um pouquinho para o outro lado: já conta como cruzou.' }
  ];
  var GUARDA = 'jogo-casa-1';
  // premio = quanto ganha quem desenha a casa completa sem cruzar (R$ 500)
  // tempo = segundos para desenhar (60; 0 = sem tempo); umTraco = sem tirar o dedo da tela
  var cfg = { premio: 500, tempo: 60, umTraco: false, rigor: 'normal', som: true };

  (function () {
    try {
      var salvo = JSON.parse(localStorage.getItem(GUARDA) || 'null');
      if (salvo) for (var c in cfg) if (typeof salvo[c] === typeof cfg[c]) cfg[c] = salvo[c];
    } catch (e) {}
    // Também dá para ajustar pelo endereço: ?premio=500&tempo=60&dedo=0&rigor=normal&som=1
    try {
      var q = new URLSearchParams(location.search), n;
      n = parseInt(q.get('premio'), 10); if (n > 0 && n <= 1000000) cfg.premio = n;
      n = parseInt(q.get('tempo'), 10); if (n >= 0 && n <= 600) cfg.tempo = n;
      if (q.get('dedo') === '1' || q.get('dedo') === '0') cfg.umTraco = q.get('dedo') === '1';
      if (q.get('rigor')) cfg.rigor = q.get('rigor');
      if (q.get('som') === '1' || q.get('som') === '0') cfg.som = q.get('som') === '1';
    } catch (e) {}
    if (!RIGORES.some(function (r) { return r.id === cfg.rigor; })) cfg.rigor = 'normal';
    cfg.premio = limita(Math.round(cfg.premio) || 500, 1, 1000000);
    cfg.tempo = limita(Math.round(cfg.tempo) || 0, 0, 600);
  })();

  function salvar() { try { localStorage.setItem(GUARDA, JSON.stringify(cfg)); } catch (e) {} }
  function rigorAtual() { return RIGORES.filter(function (r) { return r.id === cfg.rigor; })[0]; }
  // próximo valor da lista, para cima ou para baixo (fica onde está se não tiver)
  function passoEm(lista, v, mais) {
    var i;
    if (mais) { for (i = 0; i < lista.length; i++) if (lista[i] > v) return lista[i]; return v; }
    for (i = lista.length - 1; i >= 0; i--) if (lista[i] < v) return lista[i];
    return v;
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
      // encostou numa linha sem cruzar: um "plim" baixinho
      encosta: function () { nota(1568, 0, 0.09, 'sine', 0.1); nota(2093, 0.05, 0.12, 'sine', 0.07); },
      // cruzou: buzina
      cruzou: function () {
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

  // Painel à esquerda (30% da largura) e a folha no resto, sem passar de 1500.
  function largPainel() { return parseFloat(palco.style.getPropertyValue('--pw')) || 560; }
  function arrumar() {
    if (!G.W) return;
    var pw = Math.max(470, Math.round(G.W * 0.3));
    palco.style.setProperty('--pw', pw + 'px');
    var x0 = 28 + pw + 40, x1 = G.W - 30, w = Math.min(x1 - x0, 1500);
    palco.style.setProperty('--cx', Math.round(x0 + (x1 - x0 - w) / 2) + 'px');
    palco.style.setProperty('--cw', Math.round(w) + 'px');
    caberBotoes();
    caberLista();
    ajustarTela();
  }

  // ------------------------------------------------------------ estado
  var estado = 'inicio';      // inicio | contagem | desenhando | cruzou | julgando | fim | revendo
  var resultado = null;       // valeu | faltou | cruzou
  var rodada = 0;             // muda a cada jogo: cancela o que estiver agendado

  // ------------------------------------------------------------ a folha
  // O desenho fica em "unidades do desenho" (D), que são os px do palco no começo da rodada. Se a
  // tela mudar de tamanho no meio (o celular girou), o desenho é escalado para caber (V).
  var folha = $('folha'), tela = $('tela'), pincel = tela.getContext('2d');
  var D = { w: 1000, h: 800 };
  var V = { s: 1, ox: 0, oy: 0, k: 1, lw: 0, lh: 0, x: 0, y: 0 };
  var LW = 16, EPS = 16;           // grossura do traço e folga para "encostar" (unidades do desenho)
  var CEL = 2, PASSO = 2;          // casinha da grade e passo da checagem
  var tracos = [];                 // [{ p: [x, y, x, y...], t: [ms...], cor: 0 | 1 (cruzou) }]
  var atual = null;                // o traço sendo feito
  var dedoId = null;               // o ponteiro que está desenhando (os outros são ignorados)
  var T0 = 0;                      // quando começou a valer (para o "Rever")
  var marca = null;                // onde cruzou { x, y }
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
  function riscar(ax, ay, bx, by) {
    pincel.strokeStyle = TINTA;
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

  // ------------------------------------------------------------ a grade das faixas
  var grade = null, gw = 0, gh = 0, visto = null, busca = null, geracao = 0;
  function novaGrade() {
    gw = Math.ceil(D.w / CEL) + 1;
    gh = Math.ceil(D.h / CEL) + 1;
    grade = new Uint8Array(gw * gh);
    visto = new Int32Array(gw * gh);
    busca = new Int32Array(gw * gh);
    geracao = 0;
  }
  function celula(x, y) {
    var i = Math.floor(x / CEL), j = Math.floor(y / CEL);
    if (i < 0 || j < 0 || i >= gw || j >= gh) return -1;
    return j * gw + i;
  }
  function naFaixa(x, y) { var c = celula(x, y); return c >= 0 && grade[c] === 1; }
  // Marca a faixa em volta do segmento a-b: toda casinha com o centro a menos de EPS do risco.
  function carimbar(ax, ay, bx, by) {
    var r = EPS, r2 = r * r;
    var i0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) / CEL)), i1 = Math.min(gw - 1, Math.floor((Math.max(ax, bx) + r) / CEL));
    var j0 = Math.max(0, Math.floor((Math.min(ay, by) - r) / CEL)), j1 = Math.min(gh - 1, Math.floor((Math.max(ay, by) + r) / CEL));
    var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    for (var j = j0; j <= j1; j++) {
      var cy = (j + 0.5) * CEL, lin = j * gw;
      for (var i = i0; i <= i1; i++) {
        var cx = (i + 0.5) * CEL, t = L2 ? ((cx - ax) * dx + (cy - ay) * dy) / L2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var ex = ax + t * dx - cx, ey = ay + t * dy - cy;
        if (ex * ex + ey * ey <= r2) grade[lin + i] = 1;
      }
    }
  }
  function carimbarTraco(tr, de) {
    var p = tr.p, n = p.length / 2;
    if (n === 1) { carimbar(p[0], p[1], p[0], p[1]); return; }
    for (var i = de || 0; i < n - 1; i++) carimbar(p[2 * i], p[2 * i + 1], p[2 * i + 2], p[2 * i + 3]);
  }
  function refazerGrade() {
    if (grade) grade.fill(0);
    for (var i = 0; i < tracos.length; i++) carimbarTraco(tracos[i]);
  }
  // Dá para ir de A até B sem passar por nenhuma faixa, sem sair da caixa (x0, y0)-(x1, y1)?
  function ligados(ax, ay, bx, by, x0, y0, x1, y1) {
    var a = celula(ax, ay), b = celula(bx, by);
    if (a < 0 || b < 0 || grade[a] || grade[b]) return true;
    if (a === b) return true;
    var i0 = Math.max(0, Math.floor(x0 / CEL)), i1 = Math.min(gw - 1, Math.floor(x1 / CEL));
    var j0 = Math.max(0, Math.floor(y0 / CEL)), j1 = Math.min(gh - 1, Math.floor(y1 / CEL));
    var g = ++geracao, ini = 0, fim = 0, c, i, j, v;
    busca[fim++] = a;
    visto[a] = g;
    while (ini < fim) {
      c = busca[ini++];
      if (c === b) return true;
      i = c % gw;
      j = (c - i) / gw;
      if (i > i0) { v = c - 1; if (visto[v] !== g && !grade[v]) { visto[v] = g; busca[fim++] = v; } }
      if (i < i1) { v = c + 1; if (visto[v] !== g && !grade[v]) { visto[v] = g; busca[fim++] = v; } }
      if (j > j0) { v = c - gw; if (visto[v] !== g && !grade[v]) { visto[v] = g; busca[fim++] = v; } }
      if (j < j1) { v = c + gw; if (visto[v] !== g && !grade[v]) { visto[v] = g; busca[fim++] = v; } }
    }
    return false;
  }

  // ------------------------------------------------------------ a checagem do traço
  // O próprio traço também conta (fechar a janela passando do canto cruza), mas o pedaço logo atrás
  // do dedo ainda não: um segmento só entra na grade quando o dedo já está a mais de EPS + MARGEM
  // dele. Enquanto o dedo está dentro de uma faixa nada entra, para a grade não mudar no meio.
  var MARGEM = 6;
  var chk = null;   // { dentro, entrou, ax, ay, cam: [x, y...], x0, y0, x1, y1, px, py, pend: [segmentos] }

  function iniciarChecagem(x, y) {
    var d = naFaixa(x, y);
    chk = { dentro: d, entrou: false, ax: 0, ay: 0, cam: d ? [x, y] : [], x0: x, y0: y, x1: x, y1: y, px: x, py: y, pend: [] };
  }
  // Anda do último ponto até (x, y) em passinhos. Devolve onde cruzou (ou null).
  function checarAte(x, y) {
    var c = chk, dx = x - c.px, dy = y - c.py;
    var n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / PASSO));
    var antx = c.px, anty = c.py;
    for (var k = 1; k <= n; k++) {
      var qx = c.px + dx * k / n, qy = c.py + dy * k / n;
      if (naFaixa(qx, qy)) {
        if (!c.dentro) {
          // chegou numa linha: guarda o último ponto livre
          c.dentro = true;
          c.entrou = true;
          c.ax = antx;
          c.ay = anty;
          c.cam = [qx, qy];
          c.x0 = Math.min(antx, qx); c.x1 = Math.max(antx, qx);
          c.y0 = Math.min(anty, qy); c.y1 = Math.max(anty, qy);
        } else {
          c.cam.push(qx, qy);
          if (qx < c.x0) c.x0 = qx; else if (qx > c.x1) c.x1 = qx;
          if (qy < c.y0) c.y0 = qy; else if (qy > c.y1) c.y1 = qy;
        }
      } else if (c.dentro) {
        // saiu da linha: voltou do mesmo lado ou passou para o outro?
        c.dentro = false;
        if (c.entrou) {
          var M = 2 * EPS + 2 * CEL;
          var meio = Math.floor(c.cam.length / 4) * 2;
          if (!ligados(c.ax, c.ay, qx, qy, Math.min(c.x0, qx) - M, Math.min(c.y0, qy) - M, Math.max(c.x1, qx) + M, Math.max(c.y1, qy) + M)) {
            c.px = qx;
            c.py = qy;
            return { x: c.cam[meio], y: c.cam[meio + 1] };
          }
          encostou(c.cam[meio], c.cam[meio + 1]);
        }
        c.entrou = false;
        c.cam = [];
      }
      antx = qx;
      anty = qy;
    }
    c.px = x;
    c.py = y;
    return null;
  }
  // Põe na grade os pedaços do traço que já ficaram longe do dedo.
  function marcarPendentes(x, y) {
    if (chk.dentro) return;
    var p = atual.p, lim = EPS + MARGEM, lim2 = lim * lim, pend = chk.pend;
    for (var k = pend.length - 1; k >= 0; k--) {
      var i = pend[k], ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * i + 2], by = p[2 * i + 3];
      var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      var t = L2 ? ((x - ax) * dx + (y - ay) * dy) / L2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      var ex = ax + t * dx - x, ey = ay + t * dy - y;
      if (ex * ex + ey * ey >= lim2) { carimbar(ax, ay, bx, by); pend.splice(k, 1); }
    }
  }

  // ------------------------------------------------------------ desenhar
  function agoraMs() { return Math.round(performance.now() - T0); }
  function comecarTraco(x, y) {
    atual = { p: [x, y], t: [agoraMs()], cor: 0 };
    tracos.push(atual);
    $('quadro').classList.add('riscado');
    iniciarChecagem(x, y);
    prepararPincel();
    pincel.fillStyle = TINTA;
    pincel.beginPath();
    pincel.arc(x, y, LW / 2, 0, Math.PI * 2);
    pincel.fill();
  }
  function moverTraco(x, y) {
    var p = atual.p, n = p.length, lx = p[n - 2], ly = p[n - 1];
    var dx = x - lx, dy = y - ly;
    if (dx * dx + dy * dy < 1) return;
    var cruz = checarAte(x, y);
    if (cruz) {
      // para o traço onde saiu do outro lado
      p.push(chk.px, chk.py);
      atual.t.push(agoraMs());
      cruzou(cruz);
      return;
    }
    p.push(x, y);
    atual.t.push(agoraMs());
    chk.pend.push(p.length / 2 - 2);
    riscar(lx, ly, x, y);
    marcarPendentes(x, y);
  }
  // Tirou o dedo (ou acabou o tempo): o traço entra todo na grade. Devolve se o traço ficou.
  function fecharTraco() {
    var tr = atual, c = chk;
    atual = null;
    chk = null;
    largarDedo();
    if (!tr) return false;
    if (c && c.dentro && c.entrou) {
      var meio = Math.floor(c.cam.length / 4) * 2;
      encostou(c.cam[meio], c.cam[meio + 1]);
    }
    // sem tirar o dedo: um toquezinho à toa (menos de 30) não vale como o traço da pessoa
    if (cfg.umTraco && comprimento(tr) < 30) {
      tracos.pop();
      refazerGrade();
      redesenhar();
      if (!tracos.length) $('quadro').classList.remove('riscado');
      return false;
    }
    if (c) for (var k = 0; k < c.pend.length; k++) {
      var i = c.pend[k], p = tr.p;
      carimbar(p[2 * i], p[2 * i + 1], p[2 * i + 2], p[2 * i + 3]);
    }
    if (tr.p.length === 2) carimbar(tr.p[0], tr.p[1], tr.p[0], tr.p[1]);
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

  // Só encostou: um círculo verde que some (e um "plim" baixinho), no máximo a cada 1/4 de segundo.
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
  // Onde cruzou: o círculo vermelho.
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
    var el = $('premio'), b = el.querySelector('b'), t = reais(cfg.premio), n = t.length;
    var ganhou = estado === 'fim' || estado === 'revendo' ? resultado === 'valeu' : false;
    var perdeu = (estado === 'fim' || estado === 'revendo' || estado === 'cruzou') && !ganhou;
    el.className = 'premio' + (perdeu ? ' perdeu' : '');
    el.querySelector('span').textContent = ganhou ? 'Ganhou' : perdeu ? 'Perdeu' : 'Valendo';
    b.textContent = t;
    b.style.fontSize = (n <= 6 ? 56 : n === 7 ? 50 : n === 8 ? 44 : n === 9 ? 38 : 32) + 'px';
    if (anima) {
      el.classList.remove('bate');
      void el.offsetWidth;
      el.classList.add('bate');
    }
  }
  function pintarPainel() {
    var a = $('acao');
    var modo = estado === 'julgando' ? 'julga' : estado === 'fim' || estado === 'revendo' || estado === 'cruzou' ? 'fim' : 'desenho';
    a.className = 'acao ' + modo + (modo === 'desenho' && cfg.umTraco ? ' um' : '');
    $('pronto').disabled = !(estado === 'desenhando' && tracos.length);
    var extra = '';
    if (estado === 'julgando' && podeVoltar()) extra = 'voltar';
    else if (estado === 'revendo' && tracos.length) extra = 'rever';
    $('extra').className = 'extra' + (extra ? ' on' : '');
    $('voltar').hidden = extra !== 'voltar';
    $('rever').hidden = extra === 'voltar';
    $('lista-tit').textContent = estado === 'julgando' ? 'Tem tudo?' : 'Tem que ter';
    $('lista').classList.toggle('julga', estado === 'julgando');
    $('lei-um').hidden = !cfg.umTraco;
    if (estado !== 'julgando') { $('faltou').classList.remove('chama'); $('valeu').classList.remove('chama'); }
    palco.classList.toggle('revendo', estado === 'revendo');
    caberBotoes();
    caberLista();
  }
  function caberIcone(bt, largura, maior, menor) {
    var f = maior, sp = bt.querySelector('span');
    bt.style.fontSize = f + 'px';
    while (f > menor && sp.offsetWidth + f * 1.25 > largura) { f -= 1; bt.style.fontSize = f + 'px'; }
  }
  function caberBotoes() {
    var pw = largPainel();
    var jz = (pw - 64 - 36) / 2 - 30, so = pw - 64 - 18 - 40, tr = pw - 82 - 30;
    if (visivel($('pronto'))) caberIcone($('pronto'), so, 52, 24);
    if (visivel($('solta'))) caberIcone($('solta'), so - 20, 34, 18);
    if (visivel($('faltou'))) { caberIcone($('faltou'), jz, 46, 24); caberIcone($('valeu'), jz, 46, 24); }
    if (visivel($('voltar'))) caberIcone($('voltar'), tr, 30, 18);
    if (visivel($('rever'))) caberIcone($('rever'), tr, 30, 18);
    if (visivel($('proximo'))) encaixar($('proximo'), pw - 82 - 36, 48, 22);
  }
  function caberLista() {
    var l = $('lista');
    if (!visivel(l)) return;
    var larg = largPainel() - 66, itens = l.querySelectorAll('.itens li'), f = 50;
    function maior() {
      var m = 0;
      for (var i = 0; i < itens.length; i++) m = Math.max(m, itens[i].lastChild.offsetWidth + f * 1.46);
      return m;
    }
    for (var i = 0; i < itens.length; i++) itens[i].style.fontSize = f + 'px';
    while (f > 28 && maior() > larg) {
      f -= 2;
      for (var k = 0; k < itens.length; k++) itens[k].style.fontSize = f + 'px';
    }
    var leis = l.querySelectorAll('.lei'), fl = 25;
    function maiorLei() {
      var m = 0;
      for (var i = 0; i < leis.length; i++) if (!leis[i].hidden) m = Math.max(m, leis[i].offsetWidth);
      return m;
    }
    $('leis').style.fontSize = fl + 'px';
    while (fl > 16 && maiorLei() > larg) { fl -= 1; $('leis').style.fontSize = fl + 'px'; }
  }

  // Carimbo no canto da folha: "Cruzou!", "Sem cruzar!" ou "Tempo!".
  function carimbo(tipo, texto) {
    var s = $('selo');
    if (!tipo) { s.hidden = true; return; }
    s.className = 'selo ' + tipo;
    s.textContent = texto;
    s.hidden = false;
    s.style.animation = 'none';
    void s.offsetWidth;
    s.style.animation = '';
  }

  // ------------------------------------------------------------ tela inicial
  function prepararAbertura() {
    $('ini-valor').textContent = reais(cfg.premio);
    var rt = $('regra-tempo');
    rt.hidden = !cfg.tempo;
    rt.lastChild.textContent = 'Só ' + textoTempo(cfg.tempo);
    $('regra-dedo').hidden = !cfg.umTraco;
    ajustarTitulo();
  }
  function alturaDe(caixa) {
    var a = caixa.firstElementChild, b = caixa.lastElementChild;
    return b.offsetTop + b.offsetHeight - a.offsetTop;
  }
  function ajustarTitulo() {
    var t = $('titulo');
    if (!t || !G.W) return;
    // a casa de exemplo e as duas regras, à direita: o maior possível sem passar de 42% da largura
    // (o desenho todo vai de -425 a +425 em volta de --mx)
    var ms = Math.min(1, Math.max(0.5, (G.W * 0.42) / 850)), meia = 425 * ms;
    var mx = G.W - 40 - meia;
    var arte = $('ini-arte');
    arte.style.setProperty('--ms', ms);
    arte.style.setProperty('--mx', mx + 'px');
    var largura = Math.min(G.W * 0.62 - 60, mx - meia - 76 - 30), f = 150;
    var reg = $('regras');
    reg.classList.remove('empilha');
    caber(reg, largura, 40, 30);
    if (reg.offsetWidth > largura || reg.offsetHeight > 120) { reg.classList.add('empilha'); caber(reg, largura, 38, 16); }
    t.style.fontSize = f + 'px';
    while (f > 56 && (t.offsetWidth > largura || alturaDe(t.parentNode) > 930)) {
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
      ((estado === 'julgando' || estado === 'cruzou' || estado === 'fim') && s > 0 ? ' parado' : '');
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
    EPS = LW * rigorAtual().folga;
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
      .then(function () { if (r === rodada && estado === 'contagem') valendo(); });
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

  function valendo() {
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
  // Cruzou: para na hora. Terminou sem cruzar (Pronto, tirou o dedo ou acabou o tempo): quem
  // grava confere se tem telhado, porta e 2 janelas.
  function cruzou(pt) {
    atual.cor = 1;
    var c = chk;
    atual = null;
    chk = null;
    largarDedo();
    if (c) c.pend.length = 0;
    estado = 'cruzou';
    resultado = 'cruzou';
    pararRelogio();
    marca = { x: pt.x, y: pt.y };
    redesenhar();
    posicionarMarca();
    carimbo('no', 'Cruzou!');
    som.cruzou();
    vibra([140, 70, 140]);
    mostrarPremio(true);
    pintarPainel();
    var r = rodada;
    setTimeout(function () { if (r === rodada && estado === 'cruzou') fim('cruzou'); }, 1800);
  }
  function acabou(motivo) {
    if (estado !== 'desenhando') return;
    if (atual) fecharTraco();
    estado = 'julgando';
    rel.anda = false;
    rel.ativo = false;
    mostrarRelogio();
    carimbo(motivo === 'tempo' ? 'tempo' : 'ok', motivo === 'tempo' ? 'Tempo!' : 'Sem cruzar!');
    if (motivo === 'tempo') vibra([80, 60, 80]);
    else { som.pronto(); vibra(40); }
    $('faltou').classList.add('chama');
    $('valeu').classList.add('chama');
    pintarPainel();
  }
  function podeVoltar() { return !cfg.umTraco && (!cfg.tempo || rel.resta > 0); }
  function voltarADesenhar() {
    if (estado !== 'julgando' || !podeVoltar() || !$('pausa').hidden) return;
    estado = 'desenhando';
    carimbo(null);
    rel.ativo = cfg.tempo > 0;
    rel.seg = -1;
    mostrarRelogio();
    ligarRelogio(true);
    pintarPainel();
  }
  function julgar(valeu) {
    if (estado !== 'julgando' || !$('pausa').hidden) return;
    fim(valeu ? 'valeu' : 'faltou');
  }

  // ------------------------------------------------------------ resultado
  function fim(tipo) {
    estado = 'fim';
    resultado = tipo;
    pararRelogio();
    var ganhou = tipo === 'valeu';
    var card = $('resultado').firstChild, titulo = $('res-titulo');
    card.className = 'cartao res ' + (ganhou ? 'ganhou' : 'perdeu');
    $('res-acima').textContent = ganhou ? 'Casa completa!' : tipo === 'cruzou' ? 'Cruzou a linha!' : 'Faltou coisa!';
    titulo.innerHTML = ganhou ? 'Ganhou <span class="tag">' + reais(cfg.premio) + '</span>' : 'Não foi dessa vez';
    $('res-abaixo').textContent = ganhou ? 'Sem cruzar nenhuma linha' : tipo === 'cruzou'
      ? 'Pode encostar, mas não pode cruzar' : 'Tem que ter telhado, porta e 2 janelas';
    $('desfazer').hidden = tipo !== 'cruzou';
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
    if (resultado === 'valeu') carimbo('ok', 'Sem cruzar!');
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
    if (resultado === 'cruzou') carimbo('no', 'Cruzou!');
    else if (resultado === 'valeu') carimbo('ok', 'Sem cruzar!');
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
        var tr = tracos[seq[3 * n]], i = seq[3 * n + 1], p = tr.p;
        pincel.strokeStyle = pincel.fillStyle = TINTA;
        if (i === 0) {
          pincel.beginPath();
          pincel.arc(p[0], p[1], LW / 2, 0, Math.PI * 2);
          pincel.fill();
        } else {
          riscar(p[2 * i - 2], p[2 * i - 1], p[2 * i], p[2 * i + 1]);
        }
        n++;
      }
      if (n < total) { replay = requestAnimationFrame(passo); return; }
      terminarRever();
      if (resultado === 'cruzou') som.cruzou();
      else if (resultado === 'valeu') som.pronto();
    }
    replay = requestAnimationFrame(passo);
  }

  // Cruzou sem querer (encostou a mão, por exemplo): apaga o último traço e volta a valer.
  function desfazer() {
    if (estado !== 'fim' || resultado !== 'cruzou') return;
    $('resultado').hidden = true;
    $('confete').innerHTML = '';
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
    var chips = $('ajustes').querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i], on = false;
      if (c.hasAttribute('data-tempo')) on = +c.getAttribute('data-tempo') === cfg.tempo;
      else if (c.hasAttribute('data-um')) on = (c.getAttribute('data-um') === '1') === cfg.umTraco;
      else if (c.hasAttribute('data-rigor')) on = c.getAttribute('data-rigor') === cfg.rigor;
      else if (c.hasAttribute('data-som')) on = (c.getAttribute('data-som') === '1') === cfg.som;
      c.classList.toggle('on', on);
    }
    $('vl-valor').textContent = reais(cfg.premio);
    $('valor-obs').textContent = 'Quem desenhar a casa completa sem cruzar nenhuma linha leva ' + reais(cfg.premio) + '.';
    $('tempo-obs').textContent = cfg.tempo
      ? 'A pessoa tem ' + textoTempo(cfg.tempo) + ' para desenhar. Quando acaba, toca o alarme e você confere o desenho.'
      : 'Sem relógio: a pessoa desenha no tempo dela.';
    $('traco-obs').textContent = cfg.umTraco
      ? 'Tem que desenhar tudo de uma vez só: tirou o dedo da tela, acabou.'
      : 'Pode tirar o dedo da tela quantas vezes quiser. Quando terminar, toca em Pronto.';
    $('rigor-obs').textContent = rigorAtual().obs;
    $('som-btn').textContent = 'Som: ' + (cfg.som ? 'ligado' : 'desligado');
  }

  $('tempos').innerHTML = TEMPOS.map(function (t) {
    return '<button type="button" class="chip" data-tempo="' + t + '">' + rotTempo(t) + '</button>';
  }).join('');
  $('tracos').innerHTML = '<button type="button" class="chip" data-um="0">Pode tirar o dedo</button><button type="button" class="chip" data-um="1">Sem tirar o dedo</button>';
  $('rigores').innerHTML = RIGORES.map(function (r) { return '<button type="button" class="chip" data-rigor="' + r.id + '">' + r.nome + '</button>'; }).join('');
  $('sons').innerHTML = '<button type="button" class="chip" data-som="1">Ligado</button><button type="button" class="chip" data-som="0">Desligado</button>';

  $('ajustes').addEventListener('click', function (e) {
    var c = e.target.closest ? e.target.closest('button') : null;
    if (!c) return;
    if (c.id === 'vl-mais' || c.id === 'vl-menos') cfg.premio = passoEm(VALORES, cfg.premio, c.id === 'vl-mais');
    else if (c.hasAttribute('data-tempo')) cfg.tempo = +c.getAttribute('data-tempo');
    else if (c.hasAttribute('data-um')) cfg.umTraco = c.getAttribute('data-um') === '1';
    else if (c.hasAttribute('data-rigor')) cfg.rigor = c.getAttribute('data-rigor');
    else if (c.hasAttribute('data-som')) { cfg.som = c.getAttribute('data-som') === '1'; if (cfg.som) som.pronto(); }
    else if (c.id === 'fechar-ajustes') { $('ajustes').hidden = true; return; }
    else return;
    salvar();
    if (estado === 'inicio') {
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
  $('recomecar').addEventListener('click', novoJogo);
  $('menu-btn').addEventListener('click', function () {
    if (estado === 'contagem' || estado === 'cruzou' || estado === 'fim' || atual) return;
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

  // No notebook: Enter = começar / pronto / próxima pessoa, V = valeu, X = faltou, F = tela cheia.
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

  // Para os testes: o desenho e a grade, lidos de fora.
  window.JOGO_CASA = {
    estado: function () { return estado; },
    tracos: function () { return tracos; },
    medidas: function () { return { LW: LW, EPS: EPS, D: D, V: V, G: G }; },
    marca: function () { return marca; }
  };

  // ------------------------------------------------------------ partida
  medir();
  novoJogo();
  palco.classList.add('pronto');
})();
`;
