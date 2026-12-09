// Estilo do jogo dos objetos antigos. Mesma linguagem visual dos outros jogos: todas as medidas
// em px valem para um "palco" de 1000 de altura (e 1333 a 2400 de largura), que o script escala
// para caber em qualquer tela.

export const CSS = String.raw`
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
/* Palco deitado: painel à esquerda (dinheiro, relógio, botões) e o objeto, grande, à direita. */
:root{--tinta:#1b1d4d;--papel:#fff;--sol-claro:#ffe27a;--sol:#ffcc33;--sol-escuro:#ffbe1c;--verde:#12b56d;--vermelho:#ff3b55;--ouro:#ffd84d;
--apagado:#ffe9a3;--linha:#e7e9f7;--foco:#2f6df6;--certo:#c9f5df;--erro:#ffd3da;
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

/* ------------------------------------------------ o objeto da vez */
#cena{position:absolute;top:28px;bottom:42px;left:var(--cx,666px);width:var(--cw,1084px);z-index:2;background:var(--papel);border:5px solid var(--tinta);
border-radius:44px;box-shadow:0 12px 0 var(--tinta);display:flex;flex-direction:column}
#obj{position:relative;flex:1;min-height:0;padding:34px 40px 12px}
#obj svg{width:100%;height:100%;overflow:visible}
#cena.sai #obj{animation:sai .26s ease-in forwards}
#cena.entra #obj{animation:aparece .5s cubic-bezier(.2,1.3,.4,1)}
@keyframes sai{0%{transform:none;opacity:1}100%{transform:translateX(-12%) scale(.8) rotate(-6deg);opacity:0}}
@keyframes aparece{0%{transform:translateX(12%) scale(.75) rotate(6deg);opacity:0}100%{transform:none;opacity:1}}
.duvida{position:absolute;left:0;top:0;width:100%;height:100%;display:grid;place-items:center;font-size:460px;line-height:1;opacity:.12}
/* embaixo do objeto: a pergunta e, depois de julgar, a resposta */
#resp{flex:none;height:250px;margin:0 24px 24px;border:5px solid var(--tinta);border-radius:30px;background:var(--ouro);display:flex;flex-direction:column;
align-items:center;justify-content:center;text-align:center;padding:12px 30px 16px;overflow:hidden;transition:background-color .2s,color .2s}
#resp .rp-q{font-size:92px;letter-spacing:-.01em;white-space:nowrap}
#resp .rp-nome{display:block;font-size:62px;white-space:nowrap}
#resp .rp-serve{margin-top:12px;font-size:50px;line-height:1.14;text-transform:none;font-weight:800;letter-spacing:0}
#resp span{display:inline-block}
#resp.ok{background:var(--verde);color:var(--papel)}
#resp.no{background:var(--vermelho);color:var(--papel)}
#resp.vira{animation:vira .45s cubic-bezier(.2,1.3,.4,1)}
@keyframes vira{0%{transform:scale(.9)}100%{transform:scale(1)}}
/* carimbo no canto: "+R$ 100", "Errou!" ou "Tempo!" */
.selo{position:absolute;right:30px;top:30px;z-index:4;padding:14px 26px 18px;border:6px solid var(--tinta);border-radius:22px;box-shadow:0 8px 0 var(--tinta);
font-size:66px;letter-spacing:.02em;white-space:nowrap;transform:rotate(7deg);animation:carimbo .42s cubic-bezier(.2,1.5,.4,1)}
.selo.ok{background:var(--verde);color:var(--papel)}
.selo.no{background:var(--vermelho);color:var(--papel)}
.selo.tempo{background:var(--papel);color:var(--vermelho);border-color:var(--vermelho);box-shadow:0 8px 0 var(--vermelho)}
@keyframes carimbo{0%{transform:rotate(7deg) scale(2.2);opacity:0}100%{transform:rotate(7deg) scale(1);opacity:1}}

/* no fim: todos os objetos da pessoa, com certo e errado */
#revisao{position:absolute;left:0;top:0;width:100%;height:100%;padding:34px;display:grid;gap:22px;grid-template-columns:repeat(var(--cols,5),minmax(0,1fr));
grid-template-rows:repeat(var(--rows,2),minmax(0,1fr))}
.rv{position:relative;min-height:0;border:4px solid var(--tinta);border-radius:24px;background:var(--papel);box-shadow:0 6px 0 var(--tinta);display:flex;flex-direction:column;
align-items:center;padding:12px 10px 14px;animation:entra .4s cubic-bezier(.2,1.3,.4,1) both}
.rv svg{flex:1;min-height:0;width:100%;overflow:visible}
.rv b{display:block;margin-top:8px;font-size:22px;line-height:1.08;text-align:center}
.rv.ok{background:var(--certo)}
.rv.no{background:var(--erro)}
.rv .mk{position:absolute;right:-14px;top:-14px;width:50px;height:50px;border-radius:50%;border:4px solid var(--tinta);display:grid;place-items:center}
.rv.ok .mk{background:var(--verde)}
.rv.no .mk{background:var(--vermelho)}
.rv .mk svg{flex:none;width:26px;height:26px;fill:none;stroke:var(--papel);stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}

/* ------------------------------------------------ painel */
#painel{position:absolute;left:28px;top:0;bottom:0;width:var(--pw,560px);z-index:3;display:flex;flex-direction:column;justify-content:space-between;padding:32px 0 42px}
.topo-painel{position:relative;display:flex;align-items:center;justify-content:space-between;min-height:160px}
.premio{background:var(--verde);color:var(--papel);border:4px solid var(--tinta);border-radius:22px;box-shadow:0 7px 0 var(--tinta);padding:13px 22px 15px;
text-align:center;transform:rotate(-4deg);margin-left:6px}
.premio span{display:block;font-size:20px;letter-spacing:.1em}
.premio b{display:block;margin-top:7px;font-size:56px;white-space:nowrap;font-variant-numeric:tabular-nums}
.premio.bate{animation:bate .5s cubic-bezier(.2,1.5,.4,1)}
@keyframes bate{0%{transform:rotate(-4deg) scale(1)}40%{transform:rotate(-4deg) scale(1.16)}100%{transform:rotate(-4deg) scale(1)}}
.relogio{width:150px;height:150px;margin-right:6px;background:var(--papel);border:5px solid var(--tinta);border-radius:50%;box-shadow:0 7px 0 var(--tinta);
display:grid;place-content:center;text-align:center;transform:rotate(5deg);flex:none}
.relogio b{display:block;font-size:72px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.relogio span{display:block;margin-top:2px;font-size:17px;letter-spacing:.12em}
.relogio.aperto{background:var(--vermelho);color:var(--papel);animation:aperto 1s ease-in-out infinite}
.relogio.zerado{background:var(--vermelho);color:var(--papel)}
.relogio.parado{opacity:.45}
@keyframes aperto{0%,100%{transform:rotate(5deg) scale(1)}50%{transform:rotate(5deg) scale(1.1)}}
.contador{background:var(--papel);border:5px solid var(--tinta);border-radius:34px;box-shadow:0 10px 0 var(--tinta);padding:26px 30px 32px}
.ct-topo{display:flex;align-items:center;justify-content:space-between;gap:14px}
.rot-p{display:block;font-size:26px;letter-spacing:.12em;opacity:.65}
.vale{padding:8px 14px 10px;border-radius:14px;background:var(--ouro);border:4px solid var(--tinta);font-size:24px;letter-spacing:.04em;white-space:nowrap;transform:rotate(-2deg)}
#placar{display:block;margin-top:12px;font-size:96px;line-height:1.05;white-space:nowrap;font-variant-numeric:tabular-nums}
#placar span{display:inline-block}
.bolinhas{display:flex;flex-wrap:nowrap;gap:9px;margin-top:22px}
.bolinhas i{width:26px;height:26px;border-radius:50%;border:4px solid var(--tinta);background:var(--papel);transition:background-color .2s,transform .2s;flex:none}
.bolinhas i.vez{background:var(--ouro);transform:scale(1.22)}
.bolinhas i.ok{background:var(--verde)}
.bolinhas i.no{background:var(--vermelho)}

/* botões de baixo. Perguntando: "Errou" e "Acertou", grandes. Depois de julgar: o "Próximo" no lugar
   deles e, logo acima, os dois menores (para trocar se tocou no errado). */
.base-painel{display:flex;flex-direction:column;gap:24px}
.troca{display:flex;gap:16px;padding-left:82px;visibility:hidden}
.troca.on{visibility:visible}
.tr{flex:1;min-width:0;height:76px;border:4px solid var(--tinta);border-radius:22px;background:var(--papel);box-shadow:0 6px 0 var(--tinta);font-size:30px;
display:inline-flex;align-items:center;justify-content:center;gap:.3em;padding:0 10px;transition:transform .08s,box-shadow .08s,background-color .2s,opacity .2s}
.tr:active{transform:translateY(5px);box-shadow:0 1px 0 var(--tinta)}
.tr svg{flex:none;width:.95em;height:.95em;fill:none;stroke:currentColor;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
.tr span{display:inline-block;white-space:nowrap}
.tr:not(.on){opacity:.5}
.tr-no.on{background:var(--vermelho);color:var(--papel)}
.tr-ok.on{background:var(--verde);color:var(--papel)}
.acao{display:flex;align-items:center;gap:18px}
.jz{flex:1;min-width:0;height:118px;border:5px solid var(--tinta);border-radius:30px;box-shadow:0 10px 0 var(--tinta);font-size:46px;letter-spacing:.01em;
display:inline-flex;align-items:center;justify-content:center;gap:.25em;padding:0 12px;color:var(--papel);transition:transform .08s,box-shadow .08s,opacity .2s}
.jz:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
.jz svg{flex:none;width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
.jz span{display:inline-block;white-space:nowrap}
.jz-no{background:var(--vermelho)}
.jz-ok{background:var(--verde)}
.jz.chama{animation:chama 1s ease-in-out infinite}
@keyframes chama{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
#proximo{display:none;flex:1;min-width:0;height:118px;padding:0 16px;font-size:48px;border-width:5px;border-radius:30px;box-shadow:0 10px 0 var(--tinta)}
#proximo:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
#proximo span{display:inline-block}
.acao.julgado .jz,.acao.fim .jz{display:none}
.acao.julgado #proximo,.acao.fim #proximo{display:inline-grid;place-items:center}
.acao.espera .jz{opacity:.55}

.rd{width:64px;height:64px;border-radius:50%;background:var(--papel);border:4px solid var(--tinta);box-shadow:0 5px 0 var(--tinta);display:grid;place-items:center;
transition:transform .08s,box-shadow .08s;flex:none}
.rd:active{transform:translateY(4px);box-shadow:0 1px 0 var(--tinta)}
.rd svg{width:30px;height:30px;fill:none;stroke:var(--tinta);stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}

.bt{height:96px;padding:0 34px;border:4px solid var(--tinta);border-radius:24px;background:var(--papel);box-shadow:0 8px 0 var(--tinta);font-size:40px;letter-spacing:.02em;
white-space:nowrap;display:inline-grid;place-items:center;transition:transform .08s,box-shadow .08s,background-color .2s}
.bt:active{transform:translateY(6px);box-shadow:0 2px 0 var(--tinta)}
.bt-verde{background:var(--verde);color:var(--papel)}
.bt-vermelho{background:var(--vermelho);color:var(--papel)}
.bt-tinta{background:var(--tinta);color:var(--ouro)}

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
margin:0 .12em .1em 0;transform:rotate(-3deg)}
#titulo .faixa{display:inline-block;line-height:1;background:var(--papel);border:.05em solid var(--tinta);border-radius:.2em;box-shadow:0 .075em 0 var(--tinta);padding:.07em .2em .11em;
margin-top:.1em;transform:rotate(-1.5deg)}
.bt-g{height:124px;margin-top:42px;padding:0 60px;font-size:60px;border-width:5px;border-radius:30px;box-shadow:0 10px 0 var(--tinta)}
.bt-g:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
.regras{display:flex;gap:.5em;margin-top:40px;font-size:40px}
.regras.empilha{flex-direction:column;align-items:flex-start;gap:.35em}
.regra{display:inline-flex;align-items:center;gap:.4em;height:2.3em;padding:0 .9em 0 .65em;border:.15em solid var(--tinta);border-radius:1.15em;background:var(--papel);
box-shadow:0 .2em 0 var(--tinta);letter-spacing:.05em;white-space:nowrap}
.regra svg{width:1.3em;height:1.3em;flex:none;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.ini-topo{position:absolute;right:28px;top:28px;z-index:5;display:grid;grid-auto-flow:column;grid-gap:14px;align-items:center}
.mini{height:64px;padding:0 26px;border-radius:32px;background:var(--papel);border:4px solid var(--tinta);box-shadow:0 5px 0 var(--tinta);font-size:23px;letter-spacing:.06em;
transition:transform .08s,box-shadow .08s}
.mini:active{transform:translateY(4px);box-shadow:0 1px 0 var(--tinta)}
/* três objetos em cartas, à direita do título; o script calcula lugar (--mx) e tamanho (--ms) */
.ini-arte{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.ini-cartas{position:absolute;left:var(--mx,80%);top:50%;width:0;height:0;transform:translateY(16px) scale(var(--ms,.8))}
.ini-carta{position:absolute;left:-210px;top:-210px;width:420px;height:420px;padding:36px;background:var(--papel);border:6px solid var(--tinta);border-radius:46px;
box-shadow:0 12px 0 var(--tinta)}
.ini-carta svg{width:100%;height:100%;overflow:visible}
.ini-carta.c0{transform:translate(-150px,-215px) rotate(-9deg)}
.ini-carta.c1{transform:translate(160px,-30px) rotate(7deg)}
.ini-carta.c2{transform:translate(-95px,225px) rotate(-4deg)}
.ini-carta .q{position:absolute;right:-30px;bottom:-34px;width:118px;height:118px;border-radius:50%;background:var(--ouro);border:6px solid var(--tinta);
box-shadow:0 8px 0 var(--tinta);display:grid;place-items:center;font-size:84px;transform:rotate(8deg)}

/* ------------------------------------------------ cartões (ajustes, pausa, resultado) */
.modal{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3000;display:grid;place-items:center;background:rgba(27,29,77,.6)}
.cartao{background:var(--papel);border:5px solid var(--tinta);border-radius:40px;box-shadow:0 14px 0 var(--tinta);padding:44px 56px 50px;text-align:center;
animation:entra .32s cubic-bezier(.2,1.3,.4,1)}
@keyframes entra{0%{transform:scale(.7);opacity:0}100%{transform:scale(1);opacity:1}}
.cartao h2{font-size:58px;letter-spacing:-.01em}
.par{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;grid-gap:22px;margin-top:34px}

.aj{width:1120px;text-align:left;padding-top:30px;padding-bottom:30px}
.aj h2{margin-bottom:16px}
.lin{display:grid;grid-template-columns:230px 1fr;align-items:center;min-height:82px;border-top:4px solid var(--linha)}
.lin .rot{font-size:28px;letter-spacing:.06em}
.chips{display:flex;flex-wrap:wrap;margin:-6px}
.chip{margin:5px;height:60px;padding:0 18px;border:4px solid var(--tinta);border-radius:18px;background:var(--papel);font-size:27px;white-space:nowrap;
display:inline-grid;place-items:center;transition:transform .08s}
.chip:active{transform:scale(.95)}
.chip.on{background:var(--tinta);color:var(--ouro)}
.passo{display:grid;grid-auto-flow:column;justify-content:start;align-items:center;grid-gap:20px}
.passo b{min-width:230px;text-align:center;font-size:52px;white-space:nowrap}
.passo .rd{font-size:44px;line-height:1;padding-bottom:6px}
.obs{font-size:20px;line-height:1.25;letter-spacing:.02em;text-transform:none;font-weight:700;opacity:.75;padding:0 0 12px 230px;margin-top:-4px}
.aj .bt{display:grid;width:100%;height:84px;margin-top:14px}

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

@media (prefers-reduced-motion:reduce){
.jz.chama,.relogio.aperto,#cena.entra #obj,#cena.sai #obj{animation:none}
}
`;
