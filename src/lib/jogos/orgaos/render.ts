import { BORDA, CABECA, CORPO_ALTURA, CORPO_LARGURA, LUGARES, NIVEIS, ORGAOS, corpoSvg } from "./arte";
import { CLIENTE } from "./cliente";
import { CSS } from "./css";

const IC_OK = `<svg class="ic ic-ok" viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7"/></svg>`;
const IC_NO = `<svg class="ic ic-no" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const IC_CHEIA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`;
const IC_PAUSA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>`;
const IC_RELOGIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.2l2.7 1.8M9.5 2.5h5M12 2.5V6"/></svg>`;
const IC_TODOS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12.5l4.5 4.5L18 7M12.5 16l1 1L21 9.5"/></svg>`;
const IC_DESAFIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.5V3.5M7.5 8L12 3.5 16.5 8M6 11.5H5v9h14v-9h-1"/></svg>`;

// Endereço do site dos jogos (projeto próprio na Vercel, pasta site-jogos): a imagem da
// prévia do link precisa de endereço completo.
export const SITE_JOGOS = "https://jogos.omocodoteamo.com.br";

/**
 * Página do jogo "Você coloca os órgãos no lugar certo?".
 * HTML único e completo: estilo, script e desenhos vão embutidos, sem nenhuma
 * requisição extra. Depois de aberta, a página funciona até sem internet.
 * Abre na versão do público (sem dinheiro); com ?gravar=1, na versão de gravar o vídeo
 * ("Por R$ 500 você coloca...", com a escada do prêmio).
 */
function montarPagina(): string {
  // "<" escapado para os SVGs não fecharem a tag <script> por acidente.
  const dados = JSON.stringify({
    cw: CORPO_LARGURA,
    ch: CORPO_ALTURA,
    corpo: corpoSvg(),
    cabeca: CABECA,
    borda: BORDA,
    orgaos: ORGAOS,
    lugares: LUGARES,
    niveis: NIVEIS,
  }).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Você coloca os órgãos no lugar certo?</title>
<meta name="description" content="Arraste cada órgão até o lugar certo do corpo. Só 2 minutos e tem que acertar todos. Um jogo do Moço do Te Amo.">
<link rel="canonical" href="${SITE_JOGOS}/orgaos">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE_JOGOS}/orgaos">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="O Moço do Te Amo">
<meta property="og:title" content="Você coloca os órgãos no lugar certo?">
<meta property="og:description" content="Arraste cada órgão até o lugar certo do corpo. Só 2 minutos!">
<meta property="og:image" content="${SITE_JOGOS}/capa-orgaos.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Você coloca os órgãos no lugar certo? Boneco com órgãos em volta.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffcc33">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Órgãos">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<div id="area"></div>
<div id="palco" class="palco inicio">
<div id="mesa">
<div id="corpo"></div>
<div id="premio" class="premio"><span>Valendo</span><b>R$ 500</b></div>
<div id="relogio" class="relogio" hidden><b>2:00</b><span>min</span></div>
<button id="menu-btn" class="rd" type="button" aria-label="Pausar">${IC_PAUSA}</button>
<div id="dica" class="dica"></div>
<button id="conferir" class="bt bt-verde" type="button" disabled><span>Conferir</span></button>
<div id="legenda" class="legenda" hidden><span></span><i class="bola">${IC_OK}${IC_NO}</i></div>
</div>

<section id="inicio" class="tela">
<div class="ini-txt">
<h1 id="titulo">Você coloca<br>os órgãos no<br><span class="faixa">lugar certo?</span></h1>
<div id="regras" class="regras"><span id="regra-tempo" class="regra tempo">${IC_RELOGIO}<b>Só 2 minutos</b></span><span class="regra">${IC_TODOS}<b>Tem que acertar todos</b></span></div>
<button id="comecar" class="bt bt-verde bt-g" type="button">Começar</button>
</div>
<div id="ini-arte" class="ini-arte"></div>
<div class="ini-topo"><a id="credito" class="credito" href="https://links.omocodoteamo.com.br" target="_blank" rel="noopener">Um jogo do <b>Moço do Te Amo</b></a><button id="abrir-ajustes" class="mini" type="button">Ajustes</button><button id="cheia-ini" class="rd" type="button" aria-label="Tela cheia">${IC_CHEIA}</button></div>
</section>

<div id="contagem" class="contagem" hidden></div>

<div id="ajustes" class="modal" hidden><div class="cartao aj">
<div class="aj-topo"><h2>Ajustes</h2><div class="abas"><button type="button" class="aba on" data-aba="jogo">Jogo</button><button type="button" class="aba" data-aba="premio">Prêmio</button></div></div>
<div class="paineis">
<div class="painel" id="painel-jogo">
<div class="lin"><span class="rot">Nível</span><div class="chips" id="niveis"></div></div>
<p class="obs" id="nivel-obs"></p>
<div class="lin"><span class="rot">Dicas</span><div class="chips" id="dicas"></div></div>
<p class="obs" id="dicas-obs"></p>
<div class="lin"><span class="rot">Peças</span><div class="chips" id="umas"></div></div>
<p class="obs" id="uma-obs"></p>
<div class="lin"><span class="rot">Tamanho</span><div class="chips" id="iguais"></div></div>
<p class="obs" id="igual-obs"></p>
<div class="lin"><span class="rot">Tempo</span><div class="chips" id="tempos"></div></div>
<div class="lin"><span class="rot">Som</span><div class="chips" id="sons"></div></div>
</div>
<div class="painel fora" id="painel-premio">
<div class="lin"><span class="rot">Começa</span><div class="passo"><button id="pr-menos" class="rd" type="button" aria-label="Diminuir prêmio inicial">−</button><b id="pr-valor">R$ 500</b><button id="pr-mais" class="rd" type="button" aria-label="Aumentar prêmio inicial">+</button></div></div>
<div class="lin"><span class="rot">Errou</span><div class="chips" id="sobes"></div></div>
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
<div class="par"><button id="ver" class="bt" type="button">Ver resposta</button><button id="denovo" class="bt bt-verde" type="button">Jogar de novo</button></div>
<button id="desafiar" class="bt bt-tinta desafiar" type="button" hidden>${IC_DESAFIO}<span>Desafiar um amigo</span></button>
</div></div>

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

export function paginaJogoOrgaos(): string {
  if (!pagina) pagina = montarPagina();
  return pagina;
}
