import { CLIENTE } from "./cliente";
import { CSS } from "./css";

const IC_CHEIA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`;
const IC_PAUSA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>`;
const IC_RELOGIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.2l2.7 1.8M9.5 2.5h5M12 2.5V6"/></svg>`;
const IC_OK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>`;
const IC_X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const IC_CASA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 9.6V20h13V9.6"/><path d="M10 20v-5h4v5"/></svg>`;
const IC_TELHADO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 13L12 4.5l9.5 8.5"/><path d="M5.5 11v9h13v-9" opacity=".3"/></svg>`;
const IC_PORTA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 21V3.5h11V21"/><path d="M3.5 21h17"/><circle cx="14.3" cy="12.5" r="1.2" fill="currentColor" stroke="none"/></svg>`;
const IC_JANELAS = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="8.5" height="8.5" rx="1"/><rect x="13.5" y="7" width="8.5" height="8.5" rx="1"/></svg>`;
const IC_DEDO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12.5V5a2 2 0 0 1 4 0v6.5"/><path d="M13 11V9.8a2 2 0 0 1 4 0v2.4"/><path d="M17 11.6a2 2 0 0 1 4 0V15a7 7 0 0 1-7 7h-1.2a6 6 0 0 1-4.8-2.4L4.4 16a2 2 0 0 1 3.1-2.5L9 15"/></svg>`;
const IC_LAPIS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5 4 20z"/><path d="M13.5 7l3 3"/></svg>`;
const IC_REVER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/><path d="M10.5 9.2l4.5 2.8-4.5 2.8z"/></svg>`;

// A casa de exemplo da abertura: tudo encosta, nada cruza.
const TINTA = "#1b1d4d";
const CASA = `<svg viewBox="0 0 400 400" aria-hidden="true"><g fill="none" stroke="${TINTA}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M72 178V360H328V178Z"/><path d="M72 178L200 64L328 178"/><path d="M170 360V276H230V360"/><path d="M98 208H152V258H98Z"/><path d="M248 208H302V258H248Z"/></g><circle cx="216" cy="322" r="7.5" fill="${TINTA}"/></svg>`;
// As duas regras desenhadas: encostar (um "T") pode; cruzar (um "+") não pode.
const PODE = `<svg viewBox="0 0 300 200" aria-hidden="true"><g fill="none" stroke="${TINTA}" stroke-width="14" stroke-linecap="round"><path d="M40 152H260"/><path d="M150 38V152"/></g><circle cx="150" cy="152" r="27" fill="none" stroke="#12b56d" stroke-width="7"/></svg>`;
const NAO = `<svg viewBox="0 0 300 200" aria-hidden="true"><g fill="none" stroke="${TINTA}" stroke-width="14" stroke-linecap="round"><path d="M40 112H260"/><path d="M150 26V184"/></g><circle cx="150" cy="112" r="33" fill="none" stroke="#ff3b55" stroke-width="9"/></svg>`;

/**
 * Página do jogo "Por R$ 500 você desenha uma casa sem cruzar a linha?" (telhado, porta e 2 janelas;
 * pode encostar, não pode cruzar). HTML único e completo: estilo e script vão embutidos, sem nenhuma
 * requisição extra.
 */
function montarPagina(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Casa sem cruzar</title>
<meta name="description" content="Por R$ 500 você desenha uma casa com telhado, porta e 2 janelas sem cruzar a linha? Pode encostar, não pode cruzar.">
<meta name="robots" content="noindex,nofollow">
<meta property="og:title" content="Casa sem cruzar">
<meta property="og:description" content="Por R$ 500 você desenha uma casa com telhado, porta e 2 janelas sem cruzar a linha?">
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
<div class="dica">${IC_LAPIS}<b>Desenhe aqui</b><span>Pode encostar, não pode cruzar</span></div>
<canvas id="tela"></canvas>
<div id="marcas"><i id="anel" class="anel" hidden></i></div>
</div>
<div id="selo" class="selo" hidden></div>
</div>
<div id="painel">
<div class="topo-painel"><div id="premio" class="premio"><span>Valendo</span><b>R$ 500</b></div><div id="relogio" class="relogio" hidden><b>1:00</b><span>min</span></div></div>
<div id="lista" class="lista"><span id="lista-tit" class="rot-p">Tem que ter</span><ul class="itens"><li>${IC_TELHADO}<span>Telhado</span></li><li>${IC_PORTA}<span>Porta</span></li><li>${IC_JANELAS}<span>2 janelas</span></li></ul><div id="leis" class="leis"><span class="lei ok">${IC_OK}Pode encostar</span><span class="lei no">${IC_X}Não pode cruzar</span><span id="lei-um" class="lei um" hidden>${IC_DEDO}Sem tirar o dedo</span></div></div>
<div class="base-painel">
<div id="extra" class="extra"><button id="voltar" class="tr" type="button" hidden>${IC_LAPIS}<span>Voltar a desenhar</span></button><button id="rever" class="tr" type="button">${IC_REVER}<span>Rever o desenho</span></button></div>
<div id="acao" class="acao desenho"><button id="menu-btn" class="rd" type="button" aria-label="Pausar">${IC_PAUSA}</button><button id="pronto" class="jz jz-ok" type="button" disabled>${IC_OK}<span>Pronto</span></button><div id="solta" class="solta">${IC_DEDO}<span>Tirou o dedo, acabou</span></div><button id="faltou" class="jz jz-no" type="button">${IC_X}<span>Faltou</span></button><button id="valeu" class="jz jz-ok" type="button">${IC_OK}<span>Valeu!</span></button><button id="proximo" class="bt bt-tinta" type="button"><span>Próxima pessoa</span></button></div>
</div>
</div>
</div>

<section id="inicio" class="tela">
<div class="ini-txt">
<h1 id="titulo">Por<span class="tag" id="ini-valor">R$ 500</span><br>você desenha<br>uma casa<br><span class="faixa">sem cruzar a linha?</span></h1>
<div id="regras" class="regras"><span class="regra">${IC_CASA}<b>Telhado, porta e 2 janelas</b></span><span id="regra-tempo" class="regra">${IC_RELOGIO}<b>Só 1 minuto</b></span><span id="regra-dedo" class="regra" hidden>${IC_DEDO}<b>Sem tirar o dedo</b></span></div>
<button id="comecar" class="bt bt-verde bt-g" type="button">Começar</button>
</div>
<div id="ini-arte" class="ini-arte"><div class="ini-cartas"><div class="ini-casa">${CASA}</div><div class="ini-ex pode">${PODE}<b>Pode encostar</b><span class="mk">${IC_OK}</span></div><div class="ini-ex nao">${NAO}<b>Não pode cruzar</b><span class="mk">${IC_X}</span></div></div></div>
<div class="ini-topo"><button id="abrir-ajustes" class="mini" type="button">Ajustes</button><button id="cheia-ini" class="rd" type="button" aria-label="Tela cheia">${IC_CHEIA}</button></div>
</section>

<div id="ajustes" class="modal" hidden><div class="cartao aj">
<h2>Ajustes</h2>
<div class="lin"><span class="rot">Prêmio</span><div class="passo"><button id="vl-menos" class="rd" type="button" aria-label="Diminuir o prêmio">−</button><b id="vl-valor">R$ 500</b><button id="vl-mais" class="rd" type="button" aria-label="Aumentar o prêmio">+</button></div></div>
<p class="obs" id="valor-obs"></p>
<div class="lin"><span class="rot">Tempo</span><div class="chips" id="tempos"></div></div>
<p class="obs" id="tempo-obs"></p>
<div class="lin"><span class="rot">Traço</span><div class="chips" id="tracos"></div></div>
<p class="obs" id="traco-obs"></p>
<div class="lin"><span class="rot">Rigor</span><div class="chips" id="rigores"></div></div>
<p class="obs" id="rigor-obs"></p>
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
