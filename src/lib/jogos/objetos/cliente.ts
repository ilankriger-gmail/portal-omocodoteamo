// Script do jogo dos objetos antigos (roda no navegador). Fica como texto porque a página é
// servida como HTML puro, fora do React. Regras para editar: nada de crase nem de "${" aqui
// dentro, porque o arquivo todo é um template string. Som, confete, tela cheia, relógio e o palco
// que gira no celular em pé são os mesmos do jogo dos estados (src/lib/jogos/estados/cliente.ts).

export const CLIENTE = String.raw`
(function () {
  'use strict';

  var J = window.JOGO;      // { objetos: [{ id, nome, serve, nivel, svg }], niveis: [{ id, nome, obs, mistura }] }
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
  function rotTempo(t) { return t ? t + ' s' : 'Sem tempo'; }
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
  // Diminui a letra até a caixa toda caber na largura.
  function caber(el, largura, maior, menor) {
    if (!el || el.hidden) return;
    var f = maior;
    el.style.fontSize = f + 'px';
    while (f > menor && el.offsetWidth > largura) { f -= 1; el.style.fontSize = f + 'px'; }
  }
  function visivel(el) { return !!(el && el.offsetWidth); }

  var POR_ID = {};
  J.objetos.forEach(function (o) { POR_ID[o.id] = o; });

  var IC_OK = '<svg viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
  var IC_NO = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ------------------------------------------------------------ ajustes salvos
  var VALORES = [10, 20, 50, 100, 150, 200, 250, 300, 500, 1000];
  var QTDS = [5, 8, 10, 12, 15];
  var TEMPOS = [0, 10, 15, 20, 30];
  var GUARDA = 'jogo-objetos-1';
  // valor = quanto a pessoa ganha por objeto que souber pra que serve (R$ 100)
  // qtd = quantos objetos (10); tempo = segundos para cada objeto (15; 0 = sem tempo)
  var cfg = { valor: 100, qtd: 10, nivel: 'medio', tempo: 15, som: true };

  (function () {
    try {
      var salvo = JSON.parse(localStorage.getItem(GUARDA) || 'null');
      if (salvo) for (var c in cfg) if (typeof salvo[c] === typeof cfg[c]) cfg[c] = salvo[c];
    } catch (e) {}
    // Também dá para ajustar pelo endereço: ?valor=100&qtd=10&nivel=medio&tempo=15&som=1
    try {
      var q = new URLSearchParams(location.search), n;
      n = parseInt(q.get('valor'), 10); if (n > 0 && n <= 1000000) cfg.valor = n;
      n = parseInt(q.get('qtd'), 10); if (n > 0) cfg.qtd = n;
      n = parseInt(q.get('tempo'), 10); if (n >= 0 && n <= 300) cfg.tempo = n;
      if (q.get('nivel')) cfg.nivel = q.get('nivel');
      if (q.get('som') === '1' || q.get('som') === '0') cfg.som = q.get('som') === '1';
    } catch (e) {}
    if (!J.niveis.some(function (v) { return v.id === cfg.nivel; })) cfg.nivel = 'medio';
    cfg.valor = limita(Math.round(cfg.valor) || 100, 1, 1000000);
    cfg.qtd = limita(Math.round(cfg.qtd) || 10, 3, J.objetos.length);
    cfg.tempo = limita(Math.round(cfg.tempo) || 0, 0, 300);
  })();

  function salvar() { try { localStorage.setItem(GUARDA, JSON.stringify(cfg)); } catch (e) {} }
  function nivelAtual() { return J.niveis.filter(function (v) { return v.id === cfg.nivel; })[0]; }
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
      vira: function () { ruido(0, 0.09, 0.14, 3200); nota(360, 0.02, 0.14, 'triangle', 0.26, 760); },
      pronto: function () { nota(784, 0, 0.14, 'triangle', 0.25); nota(1047, 0.11, 0.24, 'triangle', 0.25); },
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
      // dinheiro entrando
      moeda: function () { nota(988, 0, 0.08, 'square', 0.11); nota(1319, 0.07, 0.42, 'square', 0.11); },
      // ganhou alguma coisa (não todos): festa menor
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

  // Painel à esquerda (34% da largura) e o cartão do objeto no resto, sem passar de 1240.
  function largPainel() { return parseFloat(palco.style.getPropertyValue('--pw')) || 560; }
  function arrumar() {
    if (!G.W) return;
    var pw = Math.max(470, Math.round(G.W * 0.34));
    palco.style.setProperty('--pw', pw + 'px');
    var x0 = 28 + pw + 40, x1 = G.W - 30, w = Math.min(x1 - x0, 1240);
    palco.style.setProperty('--cx', Math.round(x0 + (x1 - x0 - w) / 2) + 'px');
    palco.style.setProperty('--cw', Math.round(w) + 'px');
    caberBotoes();
    if (fila.length) placar($('placar').firstChild.textContent);
    caberResp();
    if (estado === 'revendo') arrumarRevisao();
  }

  // ------------------------------------------------------------ estado
  var estado = 'inicio';      // inicio | contagem | perguntando | julgado | trocando | fim | revendo
  var rodada = 0;             // muda a cada jogo: cancela o que estiver agendado
  var fila = [];              // os objetos da pessoa (ids), do mais fácil ao mais difícil
  var notas = [];             // true = sabia pra que serve, false = não sabia
  var vez = 0;                // índice do objeto da vez
  var travaAte = 0;           // logo depois de julgar, o "Próximo" espera um pouco (toque duplo)

  function acertos() {
    var a = 0;
    for (var i = 0; i < notas.length; i++) if (notas[i] === true) a++;
    return a;
  }

  // ------------------------------------------------------------ sorteio dos objetos
  // Cada pessoa: a mistura do nível (fácil, médio, difícil), sempre do mais fácil ao mais
  // difícil, sorteados dentro de cada faixa e, se der, sem repetir os da pessoa anterior.
  var RECENTES = 'jogo-objetos-recentes';
  function lerRecentes() {
    try { var v = JSON.parse(sessionStorage.getItem(RECENTES) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function salvarRecentes(v) { try { sessionStorage.setItem(RECENTES, JSON.stringify(v)); } catch (e) {} }
  var FAIXAS = ['facil', 'medio', 'dificil'];

  function montarFila() {
    var n = Math.min(cfg.qtd, J.objetos.length), mix = nivelAtual().mistura, recentes = lerRecentes();
    var grupos = FAIXAS.map(function (f) {
      var ids = J.objetos.filter(function (o) { return o.nivel === f; }).map(function (o) { return o.id; });
      var novos = embaralha(ids.filter(function (id) { return recentes.indexOf(id) < 0; }));
      var vistos = embaralha(ids.filter(function (id) { return recentes.indexOf(id) >= 0; }));
      return novos.concat(vistos);
    });
    // quantos de cada faixa: a proporção do nível, arredondada para fechar n (sobra vai para a mais fácil)
    var quer = mix.map(function (p) { return p * n; });
    var conta = quer.map(function (v) { return Math.floor(v); });
    var soma = conta[0] + conta[1] + conta[2];
    var ordem = [0, 1, 2].sort(function (a, b) { return (quer[b] - conta[b]) - (quer[a] - conta[a]) || a - b; });
    for (var k = 0; soma < n; k++, soma++) conta[ordem[k % 3]]++;
    // faixa sem objetos que cheguem: o que falta vem da vizinha
    for (var volta = 0; volta < 3; volta++) {
      for (var i = 0; i < 3; i++) {
        var sobra = conta[i] - grupos[i].length;
        if (sobra <= 0) continue;
        conta[i] -= sobra;
        var vizinhas = i === 1 ? [2, 0] : [1, 2 - i];
        for (var v = 0; v < vizinhas.length && sobra > 0; v++) {
          var t = vizinhas[v], cabe = Math.min(sobra, grupos[t].length - conta[t]);
          if (cabe > 0) { conta[t] += cabe; sobra -= cabe; }
        }
      }
    }
    fila = [];
    for (var g = 0; g < 3; g++) fila = fila.concat(embaralha(grupos[g].slice(0, conta[g])));
  }

  // ------------------------------------------------------------ dinheiro
  var mostrado = 0, quadro = 0;
  function escreveGanho(v) {
    var b = $('premio').querySelector('b'), t = reais(v), n = t.length;
    b.textContent = t;
    b.style.fontSize = (n <= 6 ? 56 : n === 7 ? 50 : n === 8 ? 44 : n === 9 ? 38 : 32) + 'px';
  }
  function mostrarGanho(v, anima) {
    if (quadro && window.cancelAnimationFrame) cancelAnimationFrame(quadro);
    quadro = 0;
    if (!anima || !window.requestAnimationFrame) { mostrado = v; escreveGanho(v); return; }
    var de = mostrado, t0 = 0, dur = 520;
    function passo(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      mostrado = Math.round(de + (v - de) * (1 - Math.pow(1 - p, 3)));
      escreveGanho(mostrado);
      quadro = p < 1 ? requestAnimationFrame(passo) : 0;
    }
    quadro = requestAnimationFrame(passo);
    var el = $('premio');
    el.classList.remove('bate');
    void el.offsetWidth;
    el.classList.add('bate');
  }
  // ------------------------------------------------------------ painel
  function placar(texto) {
    $('placar').firstChild.textContent = texto;
    encaixar($('placar'), largPainel() - 70, 96, 40);
  }
  function pintarContador(rot, texto, vale) {
    $('ct-rot').textContent = rot;
    $('vale').hidden = !vale;
    if (vale) $('vale').textContent = vale;
    placar(texto);
  }
  // Bolinhas: amarela = a vez, verde = sabia, vermelha = não sabia.
  function pintarBolinhas() {
    var n = fila.length, bs = $('bolinhas'), j;
    if (bs.children.length !== n) {
      var h = '';
      for (j = 0; j < n; j++) h += '<i></i>';
      bs.innerHTML = h;
    }
    var tam = limita(Math.floor((largPainel() - 70 + 9) / Math.max(n, 1)) - 9, 14, 26);
    var daVez = estado === 'perguntando' || estado === 'contagem' || estado === 'trocando';
    for (j = 0; j < n; j++) {
      var b = bs.children[j];
      b.className = notas[j] === true ? 'ok' : notas[j] === false ? 'no' : j === vez && daVez ? 'vez' : '';
      b.style.width = tam + 'px';
      b.style.height = tam + 'px';
    }
  }

  // Botões de baixo. Perguntando: "Errou" e "Acertou", grandes. Depois de julgar: o "Próximo"
  // no lugar deles e, logo acima, os dois menores (dá para trocar se tocou no errado).
  function pintarAcao() {
    var a = $('acao'), nota = notas[vez];
    a.className = 'acao' + (estado === 'julgado' ? ' julgado' : estado === 'revendo' ? ' fim' : estado === 'perguntando' ? '' : ' espera');
    $('troca').classList.toggle('on', estado === 'julgado');
    $('troca-no').classList.toggle('on', nota === false);
    $('troca-ok').classList.toggle('on', nota === true);
    if (estado !== 'perguntando') { $('errou').classList.remove('chama'); $('acertou').classList.remove('chama'); }
    var texto = estado === 'revendo' ? 'Próxima pessoa' : vez + 1 >= fila.length ? 'Ver resultado' : 'Próximo';
    $('proximo').innerHTML = '<span>' + texto + '</span>';
    caberBotoes();
  }
  function caberIcone(bt, largura, maior, menor) {
    var f = maior, sp = bt.querySelector('span');
    bt.style.fontSize = f + 'px';
    while (f > menor && sp.offsetWidth + f * 1.25 > largura) { f -= 1; bt.style.fontSize = f + 'px'; }
  }
  function caberBotoes() {
    var pw = largPainel();
    var jz = (pw - 64 - 36) / 2 - 30, tr = (pw - 82 - 16) / 2 - 26;
    if (visivel($('errou'))) { caberIcone($('errou'), jz, 46, 24); caberIcone($('acertou'), jz, 46, 24); }
    if ($('troca').classList.contains('on')) { caberIcone($('troca-no'), tr, 30, 18); caberIcone($('troca-ok'), tr, 30, 18); }
    if (visivel($('proximo'))) encaixar($('proximo'), pw - 82 - 36, 48, 22);
  }

  // ------------------------------------------------------------ o cartão do objeto
  function respPergunta() {
    var r = $('resp');
    r.className = '';
    r.innerHTML = '<span class="rp-q">Pra que serve?</span>';
    caberResp();
  }
  function respResposta(ok) {
    var o = POR_ID[fila[vez]], r = $('resp');
    r.className = ok ? 'ok' : 'no';
    r.innerHTML = '<b class="rp-nome"><span>' + o.nome + '</span></b><p class="rp-serve">' + o.serve + '</p>';
    void r.offsetWidth;
    r.classList.add('vira');
    caberResp();
  }
  function caberResp() {
    var r = $('resp');
    if (!visivel(r) || !r.firstChild) return;
    var larg = r.clientWidth - 64, q = r.querySelector('.rp-q');
    if (q) { caber(q, larg, 92, 40); return; }
    var nome = r.querySelector('.rp-nome'), serve = r.querySelector('.rp-serve');
    encaixar(nome, larg, 62, 30);
    var disp = r.clientHeight - 30, f = 50;
    serve.style.fontSize = f + 'px';
    while (f > 22 && nome.offsetHeight + 12 + serve.offsetHeight > disp) { f -= 2; serve.style.fontSize = f + 'px'; }
  }
  // Carimbo no canto do cartão: "+R$ 100", "Errou!" ou "Tempo!".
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
  // Três objetos em cartas, à direita do título: os mais conhecidos que NÃO estão na rodada.
  var VITRINE = ['telefone', 'maquina', 'fita', 'gramofone', 'disquete', 'lampiao', 'filme', 'antena', 'ferro', 'moedor', 'pilao', 'tabua'];
  function montarInicio() {
    var fora = VITRINE.filter(function (id) { return POR_ID[id] && fila.indexOf(id) < 0; });
    J.objetos.forEach(function (o) { if (fora.indexOf(o.id) < 0 && fila.indexOf(o.id) < 0) fora.push(o.id); });
    if (fora.length < 3) fora = fora.concat(VITRINE.filter(function (id) { return POR_ID[id]; }));
    var h = '<div class="ini-cartas">';
    for (var i = 0; i < 3; i++) {
      h += '<div class="ini-carta c' + i + '">' + POR_ID[fora[i]].svg + (i === 1 ? '<span class="q">?</span>' : '') + '</div>';
    }
    $('ini-arte').innerHTML = h + '</div>';
  }
  function prepararAbertura() {
    $('ini-valor').textContent = reais(cfg.valor);
    $('regra-qtd').lastChild.textContent = 'São ' + fila.length + ' objetos';
    var rt = $('regra-tempo');
    rt.hidden = !cfg.tempo;
    rt.lastChild.textContent = cfg.tempo + ' segundos cada';
    montarInicio();
    ajustarTitulo();
  }
  function alturaDe(caixa) {
    var a = caixa.firstElementChild, b = caixa.lastElementChild;
    return b.offsetTop + b.offsetHeight - a.offsetTop;
  }
  function ajustarTitulo() {
    var t = $('titulo');
    if (!t || !G.W) return;
    // as cartas da direita: o maior possível sem passar de 40% da largura nem da altura da tela
    var ms = Math.min(1, Math.max(0.5, (G.W * 0.40) / 800)), mw = 800 * ms;
    var mx = G.W - 40 - mw / 2;
    var arte = $('ini-arte');
    arte.style.setProperty('--ms', ms);
    arte.style.setProperty('--mx', mx + 'px');
    var largura = Math.min(G.W * 0.62 - 60, mx - mw / 2 - 76 - 30), f = 156;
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

  // ------------------------------------------------------------ relógio (o tempo de cada objeto)
  // Corre do momento em que o objeto aparece até a pessoa ser julgada. Acabou: toca o alarme e
  // aparece "Tempo!", mas quem decide se valeu é quem está gravando.
  var rel = { resta: 0, antes: 0, anda: false, ativo: false, seg: -1 };

  function mostrarRelogio() {
    var el = $('relogio');
    if (!cfg.tempo || estado === 'revendo') { el.hidden = true; return; }
    var s = Math.max(0, Math.ceil(rel.resta));
    el.hidden = false;
    el.className = 'relogio' + (rel.ativo && s > 0 && s <= 5 ? ' aperto' : '') + (s === 0 ? ' zerado' : '') +
      (estado === 'julgado' && s > 0 ? ' parado' : '');
    el.querySelector('b').textContent = s;
  }
  function ligarRelogio(sim) {
    rel.anda = !!sim && rel.ativo && rel.resta > 0 && estado === 'perguntando' &&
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
      if (s <= 5 && s > 0) som.tic(s <= 3);
    }
    if (rel.resta <= 0) {
      rel.resta = 0;
      pararRelogio();
      som.alarme();
      tempoEsgotado();
    }
  }, 100);

  function tempoEsgotado() {
    if (estado !== 'perguntando') return;
    carimbo('tempo', 'Tempo!');
    $('errou').classList.add('chama');
    $('acertou').classList.add('chama');
    vibra([80, 60, 80]);
  }

  // ------------------------------------------------------------ começar
  function comecar() {
    if (estado !== 'inicio') return;
    som.acorda();
    manterAcesa();
    salvarRecentes(fila);
    notas = [];
    vez = 0;
    mostrarGanho(0, false);
    var r = ++rodada;
    estado = 'contagem';
    $('inicio').classList.add('saiu');
    palco.classList.remove('inicio');
    // atrás da contagem: o cartão com um "?" e o relógio cheio
    $('obj').innerHTML = '<div class="duvida">?</div>';
    $('cena').className = '';
    respPergunta();
    carimbo(null);
    rel.resta = cfg.tempo;
    rel.seg = -1;
    rel.ativo = false;
    mostrarRelogio();
    pintarContador('Objeto', '1 de ' + fila.length, reais(cfg.valor) + ' cada');
    pintarBolinhas();
    pintarAcao();
    espera(450)
      .then(function () { return cfg.tempo > 0 && r === rodada ? contagem(r) : null; })
      .then(function () { if (r === rodada) mostrarObjeto(0); });
  }

  // 3, 2, 1, Valendo! (só quando tem tempo: o relógio começa a correr junto com o primeiro objeto)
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

  function mostrarObjeto(i) {
    vez = i;
    estado = 'perguntando';
    var o = POR_ID[fila[i]], cena = $('cena');
    $('obj').innerHTML = o.svg;
    respPergunta();
    carimbo(null);
    cena.classList.remove('sai', 'entra');
    void cena.offsetWidth;
    cena.classList.add('entra');
    pintarContador('Objeto', (i + 1) + ' de ' + fila.length, reais(cfg.valor) + ' cada');
    pintarBolinhas();
    pintarAcao();
    som.vira();
    rel.resta = cfg.tempo;
    rel.seg = -1;
    rel.ativo = cfg.tempo > 0;
    mostrarRelogio();
    ligarRelogio(true);
  }

  // ------------------------------------------------------------ julgar
  // Quem grava decide: a pessoa sabia pra que serve (Acertou) ou não (Errou). A resposta aparece
  // no cartão e o dinheiro sobe. Dá para trocar enquanto não passar para o próximo.
  function julgar(ok) {
    if (estado !== 'perguntando' && estado !== 'julgado') return;
    if (!$('pausa').hidden || notas[vez] === ok) return;
    var trocou = estado === 'julgado';
    notas[vez] = ok;
    estado = 'julgado';
    rel.anda = false;
    rel.ativo = false;
    mostrarRelogio();
    if (!trocou) travaAte = performance.now() + 700;
    respResposta(ok);
    carimbo(ok ? 'ok' : 'no', ok ? '+' + reais(cfg.valor) : 'Errou!');
    mostrarGanho(acertos() * cfg.valor, true);
    if (ok) {
      som.certo(acertos());
      setTimeout(som.moeda, 140);
      vibra(40);
    } else {
      som.errado();
      vibra([70, 50, 70]);
    }
    pintarBolinhas();
    pintarAcao();
  }

  function proximo() {
    if (estado === 'revendo') { novoJogo(); return; }
    if (estado !== 'julgado' || performance.now() < travaAte || !$('pausa').hidden) return;
    if (vez + 1 >= fila.length) { fim(); return; }
    estado = 'trocando';
    pintarAcao();
    carimbo(null);
    var r = rodada, cena = $('cena');
    cena.classList.remove('entra');
    void cena.offsetWidth;
    cena.classList.add('sai');
    espera(260).then(function () { if (r === rodada && estado === 'trocando') mostrarObjeto(vez + 1); });
  }

  // ------------------------------------------------------------ resultado
  function fim() {
    estado = 'fim';
    pararRelogio();
    pintarAcao();
    var n = fila.length, a = acertos(), total = a * cfg.valor;
    var card = $('resultado').firstChild, titulo = $('res-titulo');
    card.className = 'cartao res ' + (a ? 'ganhou' : 'perdeu');
    $('res-acima').textContent = a === n ? 'Gabaritou!' : a ? 'Acertou ' + a + ' de ' + n + '!' : 'Não foi dessa vez!';
    titulo.innerHTML = a ? 'Ganhou <span class="tag">' + reais(total) + '</span>' : '0 de ' + n;
    $('res-abaixo').textContent = a === n ? 'Sabia pra que servem os ' + n + ' objetos' : a ? reais(cfg.valor) + ' por objeto' : 'Não sabia nenhum objeto';
    $('resultado').hidden = false;
    var f = a ? 112 : 92;
    titulo.style.fontSize = f + 'px';
    while (f > 48 && card.offsetWidth > G.W - 90) { f -= 6; titulo.style.fontSize = f + 'px'; }
    if (a === n) {
      som.vitoria();
      confete(150);
      vibra([60, 60, 60, 60, 200]);
    } else if (a) {
      som.quase();
      confete(30 + Math.round(70 * a / n));
      vibra([60, 60, 120]);
    } else {
      som.derrota();
    }
  }

  // Depois do resultado: todos os objetos da pessoa no cartão, com certo e errado.
  function verObjetos() {
    $('resultado').hidden = true;
    estado = 'revendo';
    var n = fila.length, h = '';
    for (var i = 0; i < n; i++) {
      var o = POR_ID[fila[i]], ok = notas[i] === true;
      h += '<div class="rv ' + (ok ? 'ok' : 'no') + '" style="animation-delay:' + (i * 60) + 'ms">' + o.svg +
        '<b>' + o.nome + '</b><span class="mk">' + (ok ? IC_OK : IC_NO) + '</span></div>';
    }
    $('obj').hidden = true;
    $('resp').hidden = true;
    carimbo(null);
    var rv = $('revisao');
    rv.innerHTML = h;
    rv.hidden = false;
    arrumarRevisao();
    pintarContador('Acertou', acertos() + ' de ' + n, '');
    pintarBolinhas();
    pintarAcao();
    mostrarRelogio();
  }
  // Grade da revisão: o número de colunas que deixa cada desenho maior neste cartão.
  function arrumarRevisao() {
    var rv = $('revisao'), n = fila.length, cena = $('cena');
    var W = cena.clientWidth - 68, H = cena.clientHeight - 68, melhor = 1, maior = 0;
    for (var c = 1; c <= n; c++) {
      var l = Math.ceil(n / c);
      var lado = Math.min((W - (c - 1) * 22) / c - 20, (H - (l - 1) * 22) / l - 26 - 56);
      if (lado > maior + 0.5) { maior = lado; melhor = c; }
    }
    rv.style.setProperty('--cols', melhor);
    rv.style.setProperty('--rows', Math.ceil(n / melhor));
  }

  function novoJogo() {
    rodada++;
    estado = 'inicio';
    rel.anda = false;
    rel.ativo = false;
    notas = [];
    vez = 0;
    ['resultado', 'pausa', 'contagem'].forEach(function (id) { $(id).hidden = true; });
    $('confete').innerHTML = '';
    $('revisao').hidden = true;
    $('revisao').innerHTML = '';
    $('obj').hidden = false;
    $('resp').hidden = false;
    $('obj').innerHTML = '';
    $('cena').className = '';
    carimbo(null);
    montarFila();
    respPergunta();
    mostrarGanho(0, false);
    rel.resta = cfg.tempo;
    pintarContador('Objeto', '1 de ' + fila.length, reais(cfg.valor) + ' cada');
    pintarBolinhas();
    pintarAcao();
    mostrarRelogio();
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
      if (c.hasAttribute('data-qtd')) on = +c.getAttribute('data-qtd') === cfg.qtd;
      else if (c.hasAttribute('data-nivel')) on = c.getAttribute('data-nivel') === cfg.nivel;
      else if (c.hasAttribute('data-tempo')) on = +c.getAttribute('data-tempo') === cfg.tempo;
      else if (c.hasAttribute('data-som')) on = (c.getAttribute('data-som') === '1') === cfg.som;
      c.classList.toggle('on', on);
    }
    $('vl-valor').textContent = reais(cfg.valor);
    $('valor-obs').textContent = 'Por objeto que a pessoa souber pra que serve. Acertando os ' + cfg.qtd + ': ' + reais(cfg.valor * cfg.qtd) + '.';
    $('nivel-obs').textContent = nivelAtual().obs;
    $('tempo-obs').textContent = cfg.tempo
      ? 'Cada objeto tem ' + cfg.tempo + ' segundos. Quando acaba, toca o alarme e você decide se valeu.'
      : 'Sem relógio: a pessoa pensa o quanto quiser.';
    $('som-btn').textContent = 'Som: ' + (cfg.som ? 'ligado' : 'desligado');
  }

  $('qtds').innerHTML = QTDS.filter(function (v) { return v <= J.objetos.length; }).map(function (v) {
    return '<button type="button" class="chip" data-qtd="' + v + '">' + v + '</button>';
  }).join('');
  $('niveis').innerHTML = J.niveis.map(function (v) { return '<button type="button" class="chip" data-nivel="' + v.id + '">' + v.nome + '</button>'; }).join('');
  $('tempos').innerHTML = TEMPOS.map(function (t) {
    return '<button type="button" class="chip" data-tempo="' + t + '">' + rotTempo(t) + '</button>';
  }).join('');
  $('sons').innerHTML = '<button type="button" class="chip" data-som="1">Ligado</button><button type="button" class="chip" data-som="0">Desligado</button>';

  $('ajustes').addEventListener('click', function (e) {
    var c = e.target.closest ? e.target.closest('button') : null;
    if (!c) return;
    var refaz = false;
    if (c.id === 'vl-mais' || c.id === 'vl-menos') cfg.valor = passoEm(VALORES, cfg.valor, c.id === 'vl-mais');
    else if (c.hasAttribute('data-qtd')) { cfg.qtd = +c.getAttribute('data-qtd'); refaz = true; }
    else if (c.hasAttribute('data-nivel')) { cfg.nivel = c.getAttribute('data-nivel'); refaz = true; }
    else if (c.hasAttribute('data-tempo')) cfg.tempo = +c.getAttribute('data-tempo');
    else if (c.hasAttribute('data-som')) { cfg.som = c.getAttribute('data-som') === '1'; if (cfg.som) som.pronto(); }
    else if (c.id === 'fechar-ajustes') { $('ajustes').hidden = true; return; }
    else return;
    salvar();
    if (estado === 'inicio') {
      if (refaz) montarFila();
      pintarContador('Objeto', '1 de ' + fila.length, reais(cfg.valor) + ' cada');
      pintarBolinhas();
      mostrarRelogio();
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
  $('errou').addEventListener('click', function () { julgar(false); });
  $('acertou').addEventListener('click', function () { julgar(true); });
  $('troca-no').addEventListener('click', function () { julgar(false); });
  $('troca-ok').addEventListener('click', function () { julgar(true); });
  $('proximo').addEventListener('click', proximo);
  $('ver').addEventListener('click', verObjetos);
  $('denovo').addEventListener('click', novoJogo);
  $('recomecar').addEventListener('click', novoJogo);
  $('menu-btn').addEventListener('click', function () {
    if (estado === 'trocando' || estado === 'contagem' || estado === 'fim') return;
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

  // No notebook: A = acertou, E = errou, Enter ou seta = próximo, F = tela cheia.
  doc.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'f' || k === 'F') { telaCheia(); return; }
    if (!$('ajustes').hidden || !$('pausa').hidden || !$('resultado').hidden) return;
    if (k === 'a' || k === 'A') julgar(true);
    else if (k === 'e' || k === 'E') julgar(false);
    else if ((k === 'Enter' || k === 'ArrowRight') && !(e.target && e.target.tagName === 'BUTTON')) {
      e.preventDefault();
      if (estado === 'inicio') comecar(); else proximo();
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

  // ------------------------------------------------------------ partida
  montarFila();
  medir();
  novoJogo();
  palco.classList.add('pronto');
})();
`;
