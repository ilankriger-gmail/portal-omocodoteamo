import { CLIENTE } from "./cliente";
import { CSS } from "./css";
import { FAIXAS, NIVEIS } from "./dados";
import { MAPA_H, MAPA_W, UFS } from "./mapa";

const IC_CHEIA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`;
const IC_PAUSA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>`;
const IC_RELOGIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.2l2.7 1.8M9.5 2.5h5M12 2.5V6"/></svg>`;
const IC_X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const IC_MAIS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
const IC_MENOS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>`;

/**
 * Onde o Brasil está dentro da régua do desenho (972 x 1000), sem a margem em volta. O jogo encaixa
 * o mapa por esta caixa: assim o contorno encosta em cima e embaixo da tela.
 */
function caixaDoBrasil() {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const u of UFS) {
    const v = u.d.match(/-?\d+(?:\.\d+)?/g) ?? [];
    for (let i = 0; i + 1 < v.length; i += 2) {
      const x = Number(v[i]), y = Number(v[i + 1]);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  return { x0, y0, x1, y1 };
}

/**
 * Página do jogo "Por R$ 1.000 você acha 10 estados no mapa?" (acertou 9, leva R$ 200; acertou 8, R$ 100).
 * HTML único e completo: estilo, script e o mapa vão embutidos, sem nenhuma requisição extra.
 */
function montarPagina(): string {
  // "<" escapado para os dados não fecharem a tag <script> por acidente.
  const dados = JSON.stringify({ w: MAPA_W, h: MAPA_H, caixa: caixaDoBrasil(), ufs: UFS, faixas: FAIXAS, niveis: NIVEIS }).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Estados no mapa</title>
<meta name="description" content="Por R$ 1.000 você acha 10 estados no mapa do Brasil sem nomes? Acertou 9, leva R$ 200. Acertou 8, leva R$ 100.">
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="Estados no mapa">
<meta property="og:description" content="Por R$ 1.000 você acha 10 estados no mapa do Brasil sem nomes?">
<meta name="theme-color" content="#ffcc33">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Estados">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<div id="area"></div>
<div id="palco" class="palco inicio">
<div id="mesa">
<div id="mapa" class="mapa"></div>
<div id="nomes"><svg id="linhas" aria-hidden="true"></svg></div>
<div id="painel">
<div class="topo-painel"><div id="premio" class="premio"><span>Valendo</span><b>R$ 1.000</b></div><div id="relogio" class="relogio longo" hidden><b>2:00</b><span>min</span></div></div>
<div id="pergunta" class="pergunta"><p id="ultimo" class="ultimo" hidden>O último: onde você nasceu</p><span class="rot-p">Ache no mapa</span><b id="nome-uf"><span>?</span></b></div>
<div class="progresso"><b id="placar"><span>0 de 10</span></b><div id="bolinhas" class="bolinhas"></div><div id="escada" class="escada"></div></div>
<div class="base-painel"><button id="menu-btn" class="rd" type="button" aria-label="Pausar">${IC_PAUSA}</button><button id="confirmar" class="bt bt-verde" type="button" disabled><span>Toque no mapa</span></button></div>
</div>
<div id="zoom" class="zoom"><button id="zoom-mais" class="rd" type="button" aria-label="Aumentar o mapa">${IC_MAIS}</button><button id="zoom-menos" class="rd" type="button" aria-label="Diminuir o mapa">${IC_MENOS}</button><p id="zoom-aviso" class="zoom-aviso some" aria-live="polite"></p></div>
</div>

<section id="inicio" class="tela">
<div class="ini-txt">
<h1 id="titulo">Por <span class="tag" id="ini-premio">R$ 1.000</span><br>você acha<br><span id="ini-qtd">10</span> estados<br><span class="faixa">no mapa?</span></h1>
<div id="regras" class="regras"><span id="regra-tempo" class="regra">${IC_RELOGIO}<b>Só 2 minutos</b></span><div id="ini-escada" class="escada"></div><span id="regra-erro" class="regra erro" hidden>${IC_X}<b>Errou um, perdeu</b></span></div>
<button id="comecar" class="bt bt-verde bt-g" type="button">Começar</button>
</div>
<div id="ini-arte" class="ini-arte"></div>
<div class="ini-topo"><button id="abrir-ajustes" class="mini" type="button">Ajustes</button><button id="cheia-ini" class="rd" type="button" aria-label="Tela cheia">${IC_CHEIA}</button></div>
</section>

<div id="nasceu" class="modal" hidden><div class="cartao nasc">
<h2>Onde você nasceu?</h2>
<p class="sub">Esse vai ser o último estado</p>
<div id="ufs-nasc" class="ufs-grid"></div>
<div class="par"><button id="nasc-voltar" class="bt" type="button">Voltar</button><button id="nasc-pular" class="bt" type="button">Fora do Brasil · sortear</button></div>
</div></div>

<div id="ajustes" class="modal" hidden><div class="cartao aj">
<div class="aj-topo"><h2>Ajustes</h2><div class="abas"><button type="button" class="aba on" data-aba="jogo">Jogo</button><button type="button" class="aba" data-aba="premio">Prêmio</button></div></div>
<div class="paineis">
<div class="painel" id="painel-jogo">
<div class="lin"><span class="rot">Estados</span><div class="chips" id="qtds"></div></div>
<div class="lin"><span class="rot">Nível</span><div class="chips" id="niveis"></div></div>
<p class="obs" id="nivel-obs"></p>
<div class="lin"><span class="rot">Primeiro</span><div class="chips" id="primeiros"></div></div>
<p class="obs" id="primeiro-obs"></p>
<div class="lin"><span class="rot">Último</span><div class="chips" id="nasceus"></div></div>
<p class="obs" id="nasceu-obs"></p>
<div class="lin"><span class="rot">Tempo</span><div class="chips" id="tempos"></div></div>
<p class="obs" id="tempo-obs"></p>
<div class="lin"><span class="rot">Som</span><div class="chips" id="sons"></div></div>
</div>
<div class="painel fora" id="painel-premio">
<div class="lin"><span class="rot" id="rot-a0">10 acertos</span><div class="passo"><button id="pr-menos" class="rd" type="button" aria-label="Diminuir o prêmio de quem acerta todos">−</button><b id="pr-valor">R$ 1.000</b><button id="pr-mais" class="rd" type="button" aria-label="Aumentar o prêmio de quem acerta todos">+</button></div></div>
<div class="lin"><span class="rot" id="rot-a1">9 acertos</span><div class="passo"><button id="e1-menos" class="rd" type="button" aria-label="Diminuir o prêmio de quem erra um">−</button><b id="e1-valor">R$ 200</b><button id="e1-mais" class="rd" type="button" aria-label="Aumentar o prêmio de quem erra um">+</button></div></div>
<div class="lin"><span class="rot" id="rot-a2">8 acertos</span><div class="passo"><button id="e2-menos" class="rd" type="button" aria-label="Diminuir o prêmio de quem erra dois">−</button><b id="e2-valor">R$ 100</b><button id="e2-mais" class="rd" type="button" aria-label="Aumentar o prêmio de quem erra dois">+</button></div></div>
<p class="obs" id="quase-obs"></p>
<div class="lin"><span class="rot">Sobe</span><div class="chips" id="sobes"></div></div>
<p class="obs" id="sobe-obs"></p>
<div class="lin" id="lin-teto" hidden><span class="rot">Até</span><div class="passo" id="teto-passo"><button id="teto-menos" class="rd" type="button" aria-label="Diminuir valor máximo">−</button><b id="teto-valor">R$ 1.000</b><button id="teto-mais" class="rd" type="button" aria-label="Aumentar valor máximo">+</button></div></div>
<div class="lin" id="lin-agora" hidden><span class="rot">Agora</span><div class="chips" id="agoras"></div></div>
<p class="obs" id="agora-obs" hidden></p>
</div>
</div>
<button id="fechar-ajustes" class="bt bt-verde" type="button">Pronto</button>
</div></div>

<div id="pausa" class="modal" hidden><div class="cartao pausa">
<h2>Pausado</h2>
<button id="continuar" class="bt bt-verde" type="button">Continuar</button>
<button id="recomecar" class="bt bt-vermelho" type="button">Recomeçar</button>
<div class="par"><button id="som-btn" class="bt" type="button">Som: ligado</button><button id="cheia-btn" class="bt" type="button">Tela cheia</button></div>
</div></div>

<div id="resultado" class="modal" hidden><div class="cartao res">
<p class="acima" id="res-acima"></p>
<h2 id="res-titulo"></h2>
<p class="abaixo" id="res-abaixo"></p>
<p class="prox" id="res-prox" hidden>Próxima pessoa joga valendo<span class="tag">R$ 1.100</span></p>
<div class="par"><button id="ver" class="bt" type="button">Ver resposta</button><button id="denovo" class="bt bt-verde" type="button">Jogar de novo</button></div>
</div></div>

<div id="contagem" class="contagem" hidden></div>
<div id="confete"></div>
</div>
<noscript><p style="padding:2rem;font:700 1.2rem system-ui">Ative o JavaScript para jogar.</p></noscript>
<script>window.JOGO=${dados};</script>
<script>${CLIENTE}</script>
</body>
</html>`;
}

// A página é sempre a mesma: monta uma vez só.
let pagina: string | null = null;

export function paginaJogoEstados(): string {
  if (!pagina) pagina = montarPagina();
  return pagina;
}
