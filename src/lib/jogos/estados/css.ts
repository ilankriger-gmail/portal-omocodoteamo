// Estilo do jogo dos estados. Mesma linguagem visual do jogo dos órgãos: todas as medidas em px
// valem para um "palco" de 1000 de altura (e 1333 a 2400 de largura), que o script escala para
// caber em qualquer tela.

export const CSS = String.raw`
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
/* Palco deitado: painel da pergunta à esquerda, mapa do Brasil à direita. */
:root{--tinta:#1b1d4d;--papel:#fff;--sol-claro:#ffe27a;--sol:#ffcc33;--sol-escuro:#ffbe1c;--verde:#12b56d;--vermelho:#ff3b55;--ouro:#ffd84d;
--apagado:#ffe9a3;--linha:#e7e9f7;--foco:#2f6df6;--certo:#c9f5df;--erro:#ffd3da;--marcado:#cfdcff;--norte:#bfe9cf;--nordeste:#ffd3b0;--co:#fff0a8;--sudeste:#c9dcff;--sul:#e3cdf7;
--fonte:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;background:var(--sol)}
html,body{margin:0;width:100%;height:100%;overflow:hidden;overscroll-behavior:none}
body{position:fixed;left:0;top:0;right:0;bottom:0;color:var(--tinta);font-family:var(--fonte);font-weight:900;line-height:1;text-transform:uppercase;
-webkit-font-smoothing:antialiased;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none;background:var(--sol)}
@supports (background:repeating-conic-gradient(red 0deg 1deg,blue 1deg 2deg)){
body{background:repeating-conic-gradient(from 0deg at 50% 46%,rgba(255,255,255,0) 0deg 6deg,rgba(255,255,255,.13) 6deg 12deg),
radial-gradient(circle at 50% 46%,var(--sol-claro) 0%,var(--sol) 40%,var(--sol-escuro) 100%)}
}
/* Parte útil da tela (sem entalhe nem barras do sistema): o script mede esta caixa. */
#area{position:fixed;left:0;top:0;right:0;bottom:0;visibility:hidden;pointer-events:none}
@supports (left:env(safe-area-inset-left,0px)){
#area{left:env(safe-area-inset-left,0px);top:env(safe-area-inset-top,0px);right:env(safe-area-inset-right,0px);bottom:env(safe-area-inset-bottom,0px)}
}
button{font:inherit;color:inherit;text-transform:inherit;letter-spacing:inherit;cursor:pointer;-webkit-appearance:none;appearance:none;margin:0;padding:0;border:0;background:none}
button:focus{outline:none}
button:focus-visible{outline:5px solid var(--foco);outline-offset:4px}
svg{display:block}
h1,h2,p{margin:0}

.palco{position:fixed;left:0;top:0;width:1778px;height:1000px;transform-origin:0 0;overflow:hidden;touch-action:none;visibility:hidden}
.palco.pronto{visibility:visible}
#mesa{position:absolute;left:0;top:0;width:100%;height:100%;transition:opacity .34s ease .18s}
.palco.inicio #mesa{opacity:0;pointer-events:none;transition:opacity .15s}

/* ------------------------------------------------ mapa */
#mapa{position:absolute;left:0;top:0;width:972px;height:1000px;z-index:1}
#mapa svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 7px 0 rgba(27,29,77,.2))}
.uf{fill:var(--papel);stroke:var(--tinta);stroke-width:2.6;stroke-linejoin:round;fill-rule:evenodd;cursor:pointer;transition:fill .15s}
.uf.sel{fill:var(--ouro);stroke-width:4.5}
.uf.marcado{fill:var(--marcado)}
.uf.ok{fill:var(--verde)}
.uf.no{fill:var(--vermelho);stroke-width:4.5}
.uf.era{fill:var(--verde);stroke-width:4.5;animation:pisca .55s ease-in-out 4}
@keyframes pisca{0%,100%{fill:var(--verde)}50%{fill:var(--ouro)}}
.travado .uf{cursor:default}
.siglas text{display:none;font-family:var(--fonte);font-weight:900;text-anchor:middle;dominant-baseline:central;pointer-events:none;
fill:var(--papel);stroke:var(--tinta);stroke-width:5px;paint-order:stroke fill;stroke-linejoin:round}
.siglas text.on{display:block}
/* mapa completo no fim: cada região com uma cor e todas as siglas */
.final .uf{cursor:default}
.final .uf.r-norte:not(.ok):not(.no):not(.era){fill:var(--norte)}
.final .uf.r-nordeste:not(.ok):not(.no):not(.era){fill:var(--nordeste)}
.final .uf.r-co:not(.ok):not(.no):not(.era){fill:var(--co)}
.final .uf.r-sudeste:not(.ok):not(.no):not(.era){fill:var(--sudeste)}
.final .uf.r-sul:not(.ok):not(.no):not(.era){fill:var(--sul)}
.final .siglas text{display:block;fill:var(--tinta);stroke:none}
.final .siglas text.oculta{display:none}

/* nomes no mapa: cada um no estado onde a pessoa tocou */
#nomes{position:absolute;left:0;top:0;width:100%;height:100%;z-index:20;pointer-events:none}
#linhas{position:absolute;left:0;top:0;overflow:visible;transition:opacity .25s}
#linhas.esconde{opacity:0;transition:none}
#linhas line{stroke:var(--tinta);stroke-width:4;stroke-linecap:round}
#linhas circle{fill:var(--tinta);stroke:var(--papel);stroke-width:3}
.rotulo{position:absolute;left:0;top:0;width:0;height:0;transform:translate(var(--x),var(--y));transition:transform .45s cubic-bezier(.3,.1,.2,1)}
.rotulo.sem{transition:none}
.rotulo b{position:absolute;left:0;top:0;display:block;width:max-content;max-width:calc(230px * var(--k,1));transform:translate(-50%,-50%);padding:7px 13px 9px;border:4px solid var(--tinta);
border-radius:14px;background:var(--papel);box-shadow:0 5px 0 var(--tinta);font-size:calc(25px * var(--k,1));line-height:1.04;text-align:center;white-space:normal}
.rotulo.pendente b{background:var(--ouro);border-style:dashed;box-shadow:none}
/* no mapa final cabem mais coisas (nomes e siglas): letra um pouco menor */
#nomes.final .rotulo b{font-size:calc(22px * var(--k,1));padding:6px 11px 8px;max-width:calc(200px * var(--k,1))}
.rotulo.ok b,.rotulo.era b{background:var(--verde);color:var(--papel)}
.rotulo.no b{background:var(--vermelho);color:var(--papel)}
.rotulo.ok b,.rotulo.no b{animation:pulo .5s cubic-bezier(.3,1.5,.5,1)}
.rotulo.treme b{animation:treme .45s linear}
.rotulo .mk{position:absolute;right:-17px;top:-17px;width:36px;height:36px;border-radius:50%;border:4px solid var(--tinta);display:none;place-items:center}
.rotulo.ok .mk{display:grid;background:var(--verde)}
.rotulo.no .mk{display:grid;background:var(--vermelho)}
.rotulo .ic{display:none;width:20px;height:20px;fill:none;stroke:var(--papel);stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}
.rotulo.ok .ic-ok,.rotulo.no .ic-no{display:block}
@keyframes pulo{0%{transform:translate(-50%,-50%) scale(1)}40%{transform:translate(-50%,-50%) scale(1.18)}100%{transform:translate(-50%,-50%) scale(1)}}
@keyframes treme{0%,100%{transform:translate(-50%,-50%)}20%{transform:translate(calc(-50% - 10px),-50%)}40%{transform:translate(calc(-50% + 10px),-50%)}60%{transform:translate(calc(-50% - 7px),-50%)}80%{transform:translate(calc(-50% + 6px),-50%)}}

/* ------------------------------------------------ painel da pergunta */
#painel{position:absolute;left:28px;top:0;bottom:0;width:var(--pw,560px);z-index:3;display:flex;flex-direction:column;justify-content:space-between;padding:32px 0 40px}
.topo-painel{display:flex;align-items:center;justify-content:space-between;min-height:160px}
.premio{background:var(--verde);color:var(--papel);border:4px solid var(--tinta);border-radius:22px;box-shadow:0 7px 0 var(--tinta);padding:13px 18px 15px;
text-align:center;transform:rotate(-4deg);margin-left:6px}
.premio span{display:block;font-size:20px;letter-spacing:.1em}
.premio b{display:block;margin-top:7px;font-size:46px;white-space:nowrap}
.relogio{width:150px;height:150px;margin-right:6px;background:var(--papel);border:5px solid var(--tinta);border-radius:50%;box-shadow:0 7px 0 var(--tinta);
display:grid;place-content:center;text-align:center;transform:rotate(5deg);flex:none}
.relogio b{display:block;font-size:72px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.relogio.longo b{font-size:52px}
.relogio span{display:block;margin-top:2px;font-size:17px;letter-spacing:.12em}
.relogio.aperto{background:var(--vermelho);color:var(--papel);animation:aperto 1s ease-in-out infinite}
.relogio.zerado{background:var(--vermelho);color:var(--papel)}
@keyframes aperto{0%,100%{transform:rotate(5deg) scale(1)}50%{transform:rotate(5deg) scale(1.1)}}
.pergunta{background:var(--papel);border:5px solid var(--tinta);border-radius:34px;box-shadow:0 10px 0 var(--tinta);padding:28px 30px 34px}
.pergunta.nova{animation:nova .4s cubic-bezier(.2,1.3,.4,1)}
.pergunta.ok{background:var(--certo)}
.pergunta.no{background:var(--erro)}
@keyframes nova{0%{transform:scale(.94)}100%{transform:scale(1)}}
.rot-p{display:block;font-size:26px;letter-spacing:.12em;opacity:.65}
#nome-uf{display:block;margin-top:14px;font-size:96px;line-height:1.05;white-space:nowrap}
#nome-uf span,#placar span,#confirmar span{display:inline-block}
.ultimo{display:inline-block;margin:0 0 18px;padding:9px 16px 11px;border-radius:14px;background:var(--ouro);border:4px solid var(--tinta);font-size:24px;letter-spacing:.06em;transform:rotate(-1.5deg)}
.progresso{display:flex;flex-direction:column;align-items:flex-start;gap:14px;min-height:70px}
#placar{font-size:56px;white-space:nowrap;font-variant-numeric:tabular-nums}
.bolinhas{display:flex;flex-wrap:nowrap;gap:8px}
.bolinhas i{width:24px;height:24px;border-radius:50%;border:4px solid var(--tinta);background:var(--papel);transition:background-color .2s,transform .2s}
.bolinhas i.vez{background:var(--ouro);transform:scale(1.2)}
.bolinhas i.feito{background:var(--tinta)}
.bolinhas i.pulou{background:var(--linha)}
.bolinhas i.ok{background:var(--verde)}
.bolinhas i.no{background:var(--vermelho)}
/* escada do prêmio (8 acertos, 9 acertos, todos): no painel e na abertura; tudo em em */
.escada{display:flex;gap:.3em}
#escada{font-size:34px;margin-top:4px}
.degrau{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.22em .42em .26em;border:.12em solid var(--tinta);border-radius:.42em;
background:var(--papel);box-shadow:0 .16em 0 var(--tinta);white-space:nowrap;transition:background-color .25s,color .25s,opacity .3s}
.degrau span{display:block;font-size:.5em;letter-spacing:.06em;opacity:.7}
.degrau b{display:block;margin-top:.1em;font-size:1em}
.degrau.topo{background:var(--verde);color:var(--papel)}
.degrau.passou{background:var(--certo)}
.degrau.on{background:var(--tinta);color:var(--ouro);animation:acende .55s cubic-bezier(.2,1.4,.4,1)}
.degrau.apagado{opacity:.3}
@keyframes acende{0%{transform:scale(1)}40%{transform:scale(1.2)}100%{transform:scale(1)}}
.base-painel{display:flex;align-items:center;gap:22px}

.rd{width:64px;height:64px;border-radius:50%;background:var(--papel);border:4px solid var(--tinta);box-shadow:0 5px 0 var(--tinta);display:grid;place-items:center;
transition:transform .08s,box-shadow .08s;flex:none}
.rd:active{transform:translateY(4px);box-shadow:0 1px 0 var(--tinta)}
.rd svg{width:30px;height:30px;fill:none;stroke:var(--tinta);stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
/* "+" e "−" do tamanho do mapa: no canto de baixo, à direita (no mar); o aviso aparece ao lado */
.zoom{position:absolute;right:26px;bottom:40px;z-index:25;display:flex;flex-direction:column;gap:16px}
.zoom .rd{width:70px;height:70px}
.zoom .rd svg{width:34px;height:34px;stroke-width:3.8}
.zoom .rd.fim{opacity:.4}
.zoom-aviso{position:absolute;right:calc(100% + 18px);top:50%;transform:translateY(-50%);padding:12px 20px 14px;border-radius:18px;background:var(--tinta);color:var(--ouro);
font-size:30px;letter-spacing:.04em;white-space:nowrap;pointer-events:none;transition:opacity .3s}
.zoom-aviso.some{opacity:0}

.bt{height:96px;padding:0 34px;border:4px solid var(--tinta);border-radius:24px;background:var(--papel);box-shadow:0 8px 0 var(--tinta);font-size:40px;letter-spacing:.02em;
white-space:nowrap;display:inline-grid;place-items:center;transition:transform .08s,box-shadow .08s,background-color .2s}
.bt:active{transform:translateY(6px);box-shadow:0 2px 0 var(--tinta)}
.bt-verde{background:var(--verde);color:var(--papel)}
.bt-vermelho{background:var(--vermelho);color:var(--papel)}
.bt-tinta{background:var(--tinta);color:var(--ouro)}
.bt:disabled{background:var(--apagado);color:rgba(27,29,77,.55);border-color:rgba(27,29,77,.4);box-shadow:0 8px 0 rgba(27,29,77,.22);cursor:default;transform:none}
#confirmar{flex:1;min-width:0;height:112px;padding:0 16px;font-size:48px;border-width:5px;border-radius:28px;box-shadow:0 10px 0 var(--tinta)}
#confirmar:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
#confirmar:disabled{box-shadow:0 10px 0 rgba(27,29,77,.22);transform:none}
#confirmar.chama{animation:chama 1s ease-in-out infinite}
@keyframes chama{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}

.contagem{position:absolute;left:0;top:0;width:100%;height:100%;z-index:2500;display:grid;place-items:center;background:rgba(27,29,77,.45)}
.contagem b{font-size:440px;color:var(--papel);-webkit-text-stroke:14px var(--tinta);paint-order:stroke fill;animation:conta .7s cubic-bezier(.2,1.4,.4,1)}
.contagem b.txt{font-size:230px;color:var(--ouro)}
@keyframes conta{0%{transform:scale(.3);opacity:0}45%{transform:scale(1.1);opacity:1}100%{transform:scale(1);opacity:1}}
#confete{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3500;pointer-events:none;overflow:hidden}
#confete i{position:absolute;top:-40px;display:block;border:2px solid var(--tinta)}

/* ------------------------------------------------ tela inicial */
.tela{position:absolute;left:0;top:0;width:100%;height:100%;z-index:2000;transition:transform .35s cubic-bezier(.5,0,.3,1),opacity .22s ease}
.tela.saiu{transform:translateY(-9%);opacity:0;pointer-events:none}
.ini-txt{position:absolute;left:76px;top:0;bottom:0;width:62%;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
#titulo{font-size:120px;line-height:1.1;letter-spacing:-.015em;white-space:nowrap}
#titulo .tag{display:inline-block;line-height:1;background:var(--verde);color:var(--papel);border:.05em solid var(--tinta);border-radius:.2em;box-shadow:0 .075em 0 var(--tinta);padding:.05em .2em .09em;
margin:0 0 .1em .12em;transform:rotate(-3deg)}
#titulo .faixa{display:inline-block;line-height:1;background:var(--papel);border:.05em solid var(--tinta);border-radius:.2em;box-shadow:0 .075em 0 var(--tinta);padding:.07em .2em .11em;
margin-top:.1em;transform:rotate(-1.5deg)}
.bt-g{height:124px;margin-top:42px;padding:0 60px;font-size:60px;border-width:5px;border-radius:30px;box-shadow:0 10px 0 var(--tinta)}
.bt-g:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
.regras{display:flex;gap:.5em;margin-top:40px;font-size:40px}
.regras.empilha{flex-direction:column;align-items:flex-start;gap:.35em}
.regra{display:inline-flex;align-items:center;gap:.4em;height:2.3em;padding:0 .9em 0 .65em;border:.15em solid var(--tinta);border-radius:1.15em;background:var(--papel);
box-shadow:0 .2em 0 var(--tinta);letter-spacing:.05em;white-space:nowrap}
.regra svg{width:1.3em;height:1.3em;flex:none;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.regra.erro{background:var(--vermelho);color:var(--papel)}
.ini-topo{position:absolute;right:28px;top:28px;z-index:5;display:grid;grid-auto-flow:column;grid-gap:14px;align-items:center}
.mini{height:64px;padding:0 26px;border-radius:32px;background:var(--papel);border:4px solid var(--tinta);box-shadow:0 5px 0 var(--tinta);font-size:23px;letter-spacing:.06em;
transition:transform .08s,box-shadow .08s}
.mini:active{transform:translateY(4px);box-shadow:0 1px 0 var(--tinta)}
/* o mapa da abertura ocupa o espaço à direita do título; o script calcula lugar (--mx) e tamanho (--ms) */
.ini-arte{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.ini-mapa{position:absolute;left:var(--mx,80%);top:50%;width:972px;height:1000px;margin:-500px 0 0 -486px;transform:translateY(20px) scale(var(--ms,.7)) rotate(-3deg)}
.ini-mapa svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 9px 0 rgba(27,29,77,.22))}
.ini-mapa .uf{cursor:default}
.ini-duvida{position:absolute;left:0;top:250px;width:100%;text-align:center;font-size:420px;line-height:1;color:var(--tinta);opacity:.1}

/* ------------------------------------------------ cartões (onde nasceu, ajustes, pausa, resultado) */
.modal{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3000;display:grid;place-items:center;background:rgba(27,29,77,.6)}
.cartao{background:var(--papel);border:5px solid var(--tinta);border-radius:40px;box-shadow:0 14px 0 var(--tinta);padding:44px 56px 50px;text-align:center;
animation:entra .32s cubic-bezier(.2,1.3,.4,1)}
@keyframes entra{0%{transform:scale(.7);opacity:0}100%{transform:scale(1);opacity:1}}
.cartao h2{font-size:58px;letter-spacing:-.01em}
.par{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;grid-gap:22px;margin-top:34px}

.nasc{width:1250px;padding:36px 44px 40px}
.nasc .sub{margin-top:12px;font-size:26px;letter-spacing:.06em;opacity:.7}
.ufs-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:26px}
.ufs-grid .chip{margin:0;height:58px;padding:0 10px;font-size:23px;min-width:0}
.nasc .par{margin-top:24px}
.nasc .par .bt{height:80px;font-size:28px}

.aj{width:1120px;text-align:left;padding-top:26px;padding-bottom:30px}
.aj-topo{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.abas{display:flex;gap:6px;padding:6px;border-radius:22px;background:var(--linha)}
.aba{height:60px;padding:0 30px;border-radius:16px;font-size:26px;letter-spacing:.06em}
.aba.on{background:var(--tinta);color:var(--ouro)}
.paineis{display:grid}
.painel{grid-area:1/1}
.painel.fora{visibility:hidden}
.lin{display:grid;grid-template-columns:230px 1fr;align-items:center;min-height:76px;border-top:4px solid var(--linha)}
.lin .rot{font-size:28px;letter-spacing:.06em}
.chips{display:flex;flex-wrap:wrap;margin:-6px}
.chip{margin:5px;height:60px;padding:0 18px;border:4px solid var(--tinta);border-radius:18px;background:var(--papel);font-size:27px;white-space:nowrap;
display:inline-grid;place-items:center;transition:transform .08s}
.chip:active{transform:scale(.95)}
.chip.on{background:var(--tinta);color:var(--ouro)}
.passo{display:grid;grid-auto-flow:column;justify-content:start;align-items:center;grid-gap:20px}
.passo b{min-width:230px;text-align:center;font-size:52px;white-space:nowrap}
.passo .rd{font-size:44px;line-height:1;padding-bottom:6px}
.obs{font-size:20px;line-height:1.25;letter-spacing:.02em;text-transform:none;font-weight:700;opacity:.75;padding:0 0 10px 230px;margin-top:-4px}
.aj .bt{display:grid;width:100%;height:84px;margin-top:12px}

.pausa{width:640px}
.pausa .bt{display:grid;width:100%;margin-top:24px}
.pausa .par{margin-top:0}
.pausa .par .bt{font-size:28px;padding:0 10px}

.res{min-width:900px;padding:54px 64px 56px}
.res .acima{font-size:44px;letter-spacing:.04em}
.res h2{font-size:112px;margin-top:22px;white-space:nowrap}
.res h2 .tag{display:inline-block;background:var(--verde);color:var(--papel);border:6px solid var(--tinta);border-radius:26px;box-shadow:0 9px 0 var(--tinta);padding:4px 28px 10px;transform:rotate(-3deg)}
.res .abaixo{font-size:34px;margin-top:30px;letter-spacing:.03em}
.res.perdeu h2{font-size:92px}
.res .par{margin-top:44px}
.res .prox{margin-top:34px;padding-top:30px;border-top:4px dashed var(--linha);font-size:36px;letter-spacing:.02em;white-space:nowrap}
.res .prox .tag{display:inline-block;margin-left:.45em;padding:.06em .45em .16em;font-size:1.35em;background:var(--verde);color:var(--papel);
border:5px solid var(--tinta);border-radius:20px;box-shadow:0 7px 0 var(--tinta);transform:rotate(-2deg)}

@media (prefers-reduced-motion:reduce){
.uf.era,#confirmar.chama,.relogio.aperto,.degrau.on{animation:none}
}
`;
