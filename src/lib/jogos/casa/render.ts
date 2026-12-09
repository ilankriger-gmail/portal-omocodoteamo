import { CLIENTE } from "./cliente";
import { CSS } from "./css";

const IC_CHEIA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`;
const IC_PAUSA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>`;
const IC_RELOGIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.2l2.7 1.8M9.5 2.5h5M12 2.5V6"/></svg>`;
const IC_OK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>`;
const IC_X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const IC_DEDO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12.5V5a2 2 0 0 1 4 0v6.5"/><path d="M13 11V9.8a2 2 0 0 1 4 0v2.4"/><path d="M17 11.6a2 2 0 0 1 4 0V15a7 7 0 0 1-7 7h-1.2a6 6 0 0 1-4.8-2.4L4.4 16a2 2 0 0 1 3.1-2.5L9 15"/></svg>`;
const IC_LAPIS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5 4 20z"/><path d="M13.5 7l3 3"/></svg>`;
const IC_REVER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/><path d="M10.5 9.2l4.5 2.8-4.5 2.8z"/></svg>`;

/**
 * Página do jogo "Por R$ 500 você desenha uma casa sem passar por cima da linha?" (telhado, porta e
 * 2 janelas; pode encostar e cruzar, não pode passar por cima). Não tem desenho de exemplo em lugar
 * nenhum: a pessoa desenha do jeito dela. HTML único e completo: estilo e script vão embutidos, sem
 * nenhuma requisição extra.
 */
function montarPagina(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Casa sem passar por cima</title>
<meta name="description" content="Por R$ 500 você desenha uma casa com telhado, porta e 2 janelas sem passar por cima da linha? Pode cruzar, não pode passar por cima.">
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="Casa sem passar por cima">
<meta property="og:description" content="Por R$ 500 você desenha uma casa com telhado, porta e 2 janelas sem passar por cima da linha?">
<meta name="theme-color" content="#ffcc33">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Casa">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<div id="area"></div>
<div id="palco" class="palco inicio">
<div id="mesa">
<div id="quadro">
<div id="folha">
<div class="dica">${IC_LAPIS}<b>Desenhe aqui</b><span>Pode cruzar, não pode passar por cima</span></div>
<canvas id="tela"></canvas>
<div id="marcas"><i id="anel" class="anel" hidden></i></div>
</div>
<div id="selo" class="selo" hidden></div>
</div>
<div id="painel">
<div class="topo-painel"><div id="premio" class="premio"><span>Valendo</span><b>R$ 500</b></div><div id="relogio" class="relogio" hidden><b>2:00</b><span>min</span></div></div>
<div id="lista" class="lista"><span id="lista-tit" class="rot-p">Tem que ter</span><ul class="itens"><li><span>Telhado</span></li><li><span>Porta</span></li><li><span>2 janelas</span></li></ul><div id="leis" class="leis"><span class="lei ok">${IC_OK}Pode cruzar</span><span class="lei no">${IC_X}Não pode passar por cima</span><span id="lei-um" class="lei um" hidden>${IC_DEDO}Sem tirar o dedo</span></div></div>
<div class="base-painel">
<div id="extra" class="extra"><button id="voltar" class="tr" type="button" hidden>${IC_LAPIS}<span>Voltar a desenhar</span></button><button id="rever" class="tr" type="button">${IC_REVER}<span>Rever o desenho</span></button></div>
<div id="acao" class="acao desenho"><button id="menu-btn" class="rd" type="button" aria-label="Pausar">${IC_PAUSA}</button><button id="pronto" class="jz jz-ok" type="button" disabled>${IC_OK}<span>Pronto</span></button><div id="solta" class="solta">${IC_DEDO}<span>Tirou o dedo, acabou</span></div><button id="faltou" class="jz jz-no" type="button">${IC_X}<span>Faltou</span></button><button id="valeu" class="jz jz-ok" type="button">${IC_OK}<span>Valeu!</span></button><button id="proximo" class="bt bt-tinta" type="button"><span>Próxima pessoa</span></button></div>
</div>
</div>
</div>

<section id="inicio" class="tela">
<div class="ini-txt">
<h1 id="titulo">Por<span class="tag" id="ini-valor">R$ 500</span><br>você desenha<br>uma casa sem passar<br><span class="faixa">por cima da linha?</span></h1>
<div id="regras" class="regras"><span class="regra">${IC_LAPIS}<b>Telhado, porta e 2 janelas</b></span><span class="regra">${IC_OK}<b>Pode cruzar</b></span><span id="regra-tempo" class="regra">${IC_RELOGIO}<b>Só 2 minutos</b></span><span id="regra-dedo" class="regra" hidden>${IC_DEDO}<b>Sem tirar o dedo</b></span></div>
<button id="comecar" class="bt bt-verde bt-g" type="button">Começar</button>
</div>
<div class="ini-topo"><button id="abrir-ajustes" class="mini" type="button">Ajustes</button><button id="cheia-ini" class="rd" type="button" aria-label="Tela cheia">${IC_CHEIA}</button></div>
</section>

<div id="ajustes" class="modal" hidden><div class="cartao aj">
<div class="aj-topo"><h2>Ajustes</h2><div class="abas"><button type="button" class="aba on" data-aba="jogo">Jogo</button><button type="button" class="aba" data-aba="premio">Prêmio</button></div></div>
<div class="paineis">
<div class="painel" id="painel-jogo">
<div class="lin"><span class="rot">Tempo</span><div class="chips" id="tempos"></div></div>
<p class="obs" id="tempo-obs"></p>
<div class="lin"><span class="rot">Traço</span><div class="chips" id="tracos"></div></div>
<p class="obs" id="traco-obs"></p>
<div class="lin"><span class="rot">Rigor</span><div class="chips" id="rigores"></div></div>
<p class="obs" id="rigor-obs"></p>
<div class="lin"><span class="rot">Som</span><div class="chips" id="sons"></div></div>
</div>
<div class="painel fora" id="painel-premio">
<div class="lin"><span class="rot">Começa</span><div class="passo"><button id="pr-menos" class="rd" type="button" aria-label="Diminuir prêmio inicial">−</button><b id="pr-valor">R$ 500</b><button id="pr-mais" class="rd" type="button" aria-label="Aumentar prêmio inicial">+</button></div></div>
<div class="lin"><span class="rot">Perdeu</span><div class="chips" id="sobes"></div></div>
<p class="obs" id="sobe-obs"></p>
<div class="lin"><span class="rot">Até</span><div class="passo" id="teto-passo"><button id="teto-menos" class="rd" type="button" aria-label="Diminuir valor máximo">−</button><b id="teto-valor">R$ 1.000</b><button id="teto-mais" class="rd" type="button" aria-label="Aumentar valor máximo">+</button></div></div>
<div class="lin"><span class="rot">Agora</span><div class="chips" id="agoras"></div></div>
<p class="obs" id="agora-obs"></p>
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
<p class="prox" id="res-prox" hidden>Próxima pessoa joga valendo<span class="tag">R$ 600</span></p>
<div class="par"><button id="ver" class="bt" type="button">Ver desenho</button><button id="denovo" class="bt bt-verde" type="button">Próxima pessoa</button></div>
<button id="desfazer" class="desfazer" type="button" hidden>Foi sem querer? Apagar o último traço</button>
</div></div>

<div id="contagem" class="contagem" hidden></div>
<div id="confete"></div>
</div>
<noscript><p style="padding:2rem;font:700 1.2rem system-ui">Ative o JavaScript para jogar.</p></noscript>
<script>${CLIENTE}</script>
</body>
</html>`;
}

// A página é sempre a mesma: monta uma vez só.
let pagina: string | null = null;

export function paginaJogoCasa(): string {
  if (!pagina) pagina = montarPagina();
  return pagina;
}
