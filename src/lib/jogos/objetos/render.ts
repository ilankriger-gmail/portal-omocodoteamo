import { OBJETOS } from "./arte";
import { CLIENTE } from "./cliente";
import { CSS } from "./css";
import { NIVEIS } from "./dados";

const IC_CHEIA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`;
const IC_PAUSA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>`;
const IC_RELOGIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.2l2.7 1.8M9.5 2.5h5M12 2.5V6"/></svg>`;
const IC_PILHA = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="13" height="13" rx="2.5"/><path d="M8 4.5h10a2.5 2.5 0 0 1 2.5 2.5v10"/></svg>`;
const IC_OK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>`;
const IC_X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;

/**
 * Página do jogo "R$ 100 para cada objeto antigo que você souber pra que serve" (são 10).
 * HTML único e completo: estilo, script e os desenhos vão embutidos, sem nenhuma requisição extra.
 */
function montarPagina(): string {
  // "<" escapado para os dados não fecharem a tag <script> por acidente.
  const dados = JSON.stringify({ objetos: OBJETOS, niveis: NIVEIS }).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Objetos antigos</title>
<meta name="description" content="R$ 100 para cada objeto antigo que você souber pra que serve. São 10.">
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="Objetos antigos">
<meta property="og:description" content="R$ 100 para cada objeto antigo que você souber pra que serve. São 10.">
<meta name="theme-color" content="#ffcc33">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Objetos">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<div id="area"></div>
<div id="palco" class="palco inicio">
<div id="mesa">
<div id="cena">
<div id="obj"></div>
<div id="resp"><span class="rp-q">Pra que serve?</span></div>
<div id="selo" class="selo" hidden></div>
<div id="revisao" hidden></div>
</div>
<div id="painel">
<div class="topo-painel"><div id="premio" class="premio"><span>Ganhou</span><b>R$ 0</b></div><div id="relogio" class="relogio" hidden><b>15</b><span>seg</span></div></div>
<div id="contador" class="contador"><div class="ct-topo"><span id="ct-rot" class="rot-p">Objeto</span><span id="vale" class="vale">R$ 100 cada</span></div><b id="placar"><span>1 de 10</span></b><div id="bolinhas" class="bolinhas"></div></div>
<div class="base-painel">
<div id="troca" class="troca"><button id="troca-no" class="tr tr-no" type="button" aria-label="Trocar para errou">${IC_X}<span>Errou</span></button><button id="troca-ok" class="tr tr-ok" type="button" aria-label="Trocar para acertou">${IC_OK}<span>Acertou</span></button></div>
<div id="acao" class="acao"><button id="menu-btn" class="rd" type="button" aria-label="Pausar">${IC_PAUSA}</button><button id="errou" class="jz jz-no" type="button">${IC_X}<span>Errou</span></button><button id="acertou" class="jz jz-ok" type="button">${IC_OK}<span>Acertou</span></button><button id="proximo" class="bt bt-tinta" type="button"><span>Próximo</span></button></div>
</div>
</div>
</div>

<section id="inicio" class="tela">
<div class="ini-txt">
<h1 id="titulo"><span class="tag" id="ini-valor">R$ 100</span>para cada<br>objeto antigo<br>que você souber<br><span class="faixa">pra que serve</span></h1>
<div id="regras" class="regras"><span id="regra-qtd" class="regra">${IC_PILHA}<b>São 10 objetos</b></span><span id="regra-tempo" class="regra">${IC_RELOGIO}<b>15 segundos cada</b></span></div>
<button id="comecar" class="bt bt-verde bt-g" type="button">Começar</button>
</div>
<div id="ini-arte" class="ini-arte"></div>
<div class="ini-topo"><button id="abrir-ajustes" class="mini" type="button">Ajustes</button><button id="cheia-ini" class="rd" type="button" aria-label="Tela cheia">${IC_CHEIA}</button></div>
</section>

<div id="ajustes" class="modal" hidden><div class="cartao aj">
<h2>Ajustes</h2>
<div class="lin"><span class="rot">Objetos</span><div class="chips" id="qtds"></div></div>
<div class="lin"><span class="rot">Nível</span><div class="chips" id="niveis"></div></div>
<p class="obs" id="nivel-obs"></p>
<div class="lin"><span class="rot">Tempo</span><div class="chips" id="tempos"></div></div>
<p class="obs" id="tempo-obs"></p>
<div class="lin"><span class="rot">Prêmio</span><div class="passo"><button id="vl-menos" class="rd" type="button" aria-label="Diminuir o prêmio por objeto">−</button><b id="vl-valor">R$ 100</b><button id="vl-mais" class="rd" type="button" aria-label="Aumentar o prêmio por objeto">+</button></div></div>
<p class="obs" id="valor-obs"></p>
<div class="lin"><span class="rot">Som</span><div class="chips" id="sons"></div></div>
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
<div class="par"><button id="ver" class="bt" type="button">Ver objetos</button><button id="denovo" class="bt bt-verde" type="button">Próxima pessoa</button></div>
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

export function paginaJogoObjetos(): string {
  if (!pagina) pagina = montarPagina();
  return pagina;
}
