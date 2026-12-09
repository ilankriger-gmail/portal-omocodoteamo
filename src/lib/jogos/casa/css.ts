// Estilo do jogo da casa (desenhar sem cruzar a linha). Mesma linguagem visual dos outros jogos:
// todas as medidas em px valem para um "palco" de 1000 de altura (e 1333 a 2400 de largura), que o
// script escala para caber em qualquer tela.

export const CSS = String.raw`
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
/* Palco deitado: painel à esquerda (prêmio, relógio, o que tem que ter, botões) e a folha à direita. */
:root{--tinta:#1b1d4d;--papel:#fff;--sol-claro:#ffe27a;--sol:#ffcc33;--sol-escuro:#ffbe1c;--verde:#12b56d;--vermelho:#ff3b55;--ouro:#ffd84d;
--linha:#e7e9f7;--foco:#2f6df6;--certo:#c9f5df;--erro:#ffd3da;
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

/* ------------------------------------------------ a folha de desenhar */
#quadro{position:absolute;top:28px;bottom:42px;left:var(--cx,666px);width:var(--cw,1084px);z-index:2;background:var(--papel);border:5px solid var(--tinta);
border-radius:44px;box-shadow:0 12px 0 var(--tinta)}
#folha{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;border-radius:39px;
background-image:radial-gradient(circle,rgba(27,29,77,.14) 2.4px,rgba(27,29,77,0) 3.2px);background-size:50px 50px;background-position:center}
#tela{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
.dica{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;
pointer-events:none;opacity:.17;text-align:center;transition:opacity .25s}
.dica svg{width:140px;height:140px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.dica b{font-size:86px;letter-spacing:.01em}
.dica span{font-size:34px;letter-spacing:.06em}
#quadro.riscado .dica,.palco.revendo .dica{opacity:0}
#marcas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
/* onde cruzou: um círculo vermelho pulsando */
.anel{position:absolute;border:9px solid var(--vermelho);border-radius:50%;transform:translate(-50%,-50%);animation:anel 1.1s ease-in-out infinite}
@keyframes anel{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.16)}}
/* onde só encostou: um círculo verde que some */
.toque{position:absolute;border:6px solid var(--verde);border-radius:50%;transform:translate(-50%,-50%);opacity:0;animation:toque .8s ease-out}
@keyframes toque{0%{transform:translate(-50%,-50%) scale(.45);opacity:1}100%{transform:translate(-50%,-50%) scale(1.2);opacity:0}}
/* carimbo no canto: "Cruzou!", "Sem cruzar!" ou "Tempo!" */
.selo{position:absolute;right:30px;top:30px;z-index:4;padding:14px 26px 18px;border:6px solid var(--tinta);border-radius:22px;box-shadow:0 8px 0 var(--tinta);
font-size:66px;letter-spacing:.02em;white-space:nowrap;transform:rotate(7deg);pointer-events:none;animation:carimbo .42s cubic-bezier(.2,1.5,.4,1)}
.selo.ok{background:var(--verde);color:var(--papel)}
.selo.no{background:var(--vermelho);color:var(--papel)}
.selo.tempo{background:var(--papel);color:var(--vermelho);border-color:var(--vermelho);box-shadow:0 8px 0 var(--vermelho)}
@keyframes carimbo{0%{transform:rotate(7deg) scale(2.2);opacity:0}100%{transform:rotate(7deg) scale(1);opacity:1}}

/* ------------------------------------------------ painel */
#painel{position:absolute;left:28px;top:0;bottom:0;width:var(--pw,560px);z-index:3;display:flex;flex-direction:column;justify-content:space-between;padding:32px 0 42px}
.topo-painel{position:relative;display:flex;align-items:center;justify-content:space-between;min-height:160px}
.premio{background:var(--verde);color:var(--papel);border:4px solid var(--tinta);border-radius:22px;box-shadow:0 7px 0 var(--tinta);padding:13px 22px 15px;
text-align:center;transform:rotate(-4deg);margin-left:6px;transition:background-color .2s}
.premio span{display:block;font-size:20px;letter-spacing:.1em}
.premio b{display:block;margin-top:7px;font-size:56px;white-space:nowrap;font-variant-numeric:tabular-nums}
.premio.perdeu{background:var(--vermelho)}
.premio.perdeu b{text-decoration:line-through;text-decoration-thickness:.08em}
.premio.bate{animation:bate .5s cubic-bezier(.2,1.5,.4,1)}
@keyframes bate{0%{transform:rotate(-4deg) scale(1)}40%{transform:rotate(-4deg) scale(1.16)}100%{transform:rotate(-4deg) scale(1)}}
.relogio{width:150px;height:150px;margin-right:6px;background:var(--papel);border:5px solid var(--tinta);border-radius:50%;box-shadow:0 7px 0 var(--tinta);
display:grid;place-content:center;text-align:center;transform:rotate(5deg);flex:none}
.relogio b{display:block;font-size:72px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.relogio.longo b{font-size:52px}
.relogio span{display:block;margin-top:2px;font-size:17px;letter-spacing:.12em}
.relogio.aperto{background:var(--vermelho);color:var(--papel);animation:aperto 1s ease-in-out infinite}
.relogio.zerado{background:var(--vermelho);color:var(--papel)}
.relogio.parado{opacity:.45}
@keyframes aperto{0%,100%{transform:rotate(5deg) scale(1)}50%{transform:rotate(5deg) scale(1.1)}}

/* o que a casa tem que ter, e a regra */
.lista{background:var(--papel);border:5px solid var(--tinta);border-radius:34px;box-shadow:0 10px 0 var(--tinta);padding:24px 28px 28px;transition:background-color .2s}
.lista.julga{background:var(--ouro)}
.rot-p{display:block;font-size:26px;letter-spacing:.12em;opacity:.65}
.lista.julga .rot-p{opacity:1}
.itens{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:14px}
.itens li{display:flex;align-items:center;gap:.36em;font-size:50px;line-height:1;white-space:nowrap}
.itens svg{width:1.1em;height:1.1em;flex:none;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
.itens li span{display:inline-block}
.leis{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px;font-size:25px}
.lei{display:inline-flex;align-items:center;gap:.32em;height:2em;padding:0 .7em 0 .5em;border:4px solid var(--tinta);border-radius:1em;letter-spacing:.03em;white-space:nowrap}
.lei svg{width:1.15em;height:1.15em;flex:none;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.lei.ok{background:var(--certo)}
.lei.no{background:var(--erro)}
.lei.um{background:var(--ouro)}
.lei.um svg{stroke-width:2.2}

/* botões de baixo: "Pronto" enquanto desenha; "Faltou" e "Valeu!" para quem grava conferir;
   "Próxima pessoa" no fim. Acima deles, um botão menor ("Voltar a desenhar" ou "Rever"). */
.base-painel{display:flex;flex-direction:column;gap:24px}
.extra{display:flex;padding-left:82px;visibility:hidden}
.extra.on{visibility:visible}
.tr{flex:1;min-width:0;height:76px;border:4px solid var(--tinta);border-radius:22px;background:var(--papel);box-shadow:0 6px 0 var(--tinta);font-size:30px;
display:inline-flex;align-items:center;justify-content:center;gap:.35em;padding:0 10px;transition:transform .08s,box-shadow .08s}
.tr:active{transform:translateY(5px);box-shadow:0 1px 0 var(--tinta)}
.tr svg{flex:none;width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.tr span{display:inline-block;white-space:nowrap}
.acao{display:flex;align-items:center;gap:18px}
.jz{flex:1;min-width:0;height:118px;border:5px solid var(--tinta);border-radius:30px;box-shadow:0 10px 0 var(--tinta);font-size:46px;letter-spacing:.01em;
align-items:center;justify-content:center;gap:.25em;padding:0 12px;color:var(--papel);transition:transform .08s,box-shadow .08s,opacity .2s}
.jz:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
.jz:disabled{opacity:.45;cursor:default}
.jz:disabled:active{transform:none;box-shadow:0 10px 0 var(--tinta)}
.jz svg{flex:none;width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
.jz span{display:inline-block;white-space:nowrap}
.jz-no{background:var(--vermelho)}
.jz-ok{background:var(--verde)}
.jz.chama{animation:chama 1s ease-in-out infinite}
@keyframes chama{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
.solta{flex:1;min-width:0;height:118px;border:5px dashed var(--tinta);border-radius:30px;background:rgba(255,255,255,.6);font-size:34px;letter-spacing:.02em;
align-items:center;justify-content:center;gap:.3em;padding:0 14px}
.solta svg{flex:none;width:1.2em;height:1.2em;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.solta span{display:inline-block;white-space:nowrap}
#proximo{flex:1;min-width:0;height:118px;padding:0 16px;font-size:48px;border-width:5px;border-radius:30px;box-shadow:0 10px 0 var(--tinta)}
#proximo:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
#proximo span{display:inline-block}
#pronto,#solta,#faltou,#valeu,#proximo{display:none}
.acao.desenho:not(.um) #pronto,.acao.desenho.um #solta,.acao.julga #faltou,.acao.julga #valeu{display:inline-flex}
.acao.fim #proximo{display:inline-grid;place-items:center}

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
margin:0 0 .1em .1em;transform:rotate(-3deg)}
#titulo .faixa{display:inline-block;line-height:1;background:var(--papel);border:.05em solid var(--tinta);border-radius:.2em;box-shadow:0 .075em 0 var(--tinta);padding:.07em .2em .11em;
margin-top:.1em;transform:rotate(-1.5deg)}
.bt-g{height:124px;margin-top:42px;padding:0 60px;font-size:60px;border-width:5px;border-radius:30px;box-shadow:0 10px 0 var(--tinta)}
.bt-g:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
.regras{display:flex;flex-wrap:wrap;gap:.5em;margin-top:40px;font-size:40px}
.regras.empilha{flex-direction:column;align-items:flex-start;gap:.35em}
.regra{display:inline-flex;align-items:center;gap:.4em;height:2.3em;padding:0 .9em 0 .65em;border:.15em solid var(--tinta);border-radius:1.15em;background:var(--papel);
box-shadow:0 .2em 0 var(--tinta);letter-spacing:.05em;white-space:nowrap}
.regra svg{width:1.3em;height:1.3em;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.ini-topo{position:absolute;right:28px;top:28px;z-index:5;display:grid;grid-auto-flow:column;grid-gap:14px;align-items:center}
.mini{height:64px;padding:0 26px;border-radius:32px;background:var(--papel);border:4px solid var(--tinta);box-shadow:0 5px 0 var(--tinta);font-size:23px;letter-spacing:.06em;
transition:transform .08s,box-shadow .08s}
.mini:active{transform:translateY(4px);box-shadow:0 1px 0 var(--tinta)}
/* à direita do título: a casa de exemplo e as duas regras desenhadas; o script calcula lugar (--mx) e tamanho (--ms) */
.ini-arte{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.ini-cartas{position:absolute;left:var(--mx,80%);top:50%;width:0;height:0;transform:translateY(-30px) scale(var(--ms,.8))}
.ini-casa{position:absolute;left:-250px;top:-330px;width:500px;height:500px;padding:34px;background:var(--papel);border:6px solid var(--tinta);border-radius:50px;
box-shadow:0 12px 0 var(--tinta);transform:rotate(-3deg)}
.ini-casa svg,.ini-ex svg{width:100%;height:auto;overflow:visible}
.ini-ex{position:absolute;width:340px;padding:20px 22px 22px;background:var(--papel);border:6px solid var(--tinta);border-radius:36px;box-shadow:0 10px 0 var(--tinta);text-align:center}
.ini-ex b{display:block;margin-top:4px;font-size:29px;letter-spacing:.01em;white-space:nowrap}
.ini-ex .mk{position:absolute;right:-24px;top:-26px;width:74px;height:74px;border-radius:50%;border:5px solid var(--tinta);box-shadow:0 6px 0 var(--tinta);display:grid;place-items:center}
.ini-ex .mk svg{width:38px;height:38px;fill:none;stroke:var(--papel);stroke-width:4.4;stroke-linecap:round;stroke-linejoin:round}
.ini-ex.pode{left:-420px;top:170px;transform:rotate(-6deg)}
.ini-ex.pode .mk{background:var(--verde)}
.ini-ex.nao{left:60px;top:196px;transform:rotate(5deg)}
.ini-ex.nao .mk{background:var(--vermelho)}

/* ------------------------------------------------ cartões (ajustes, pausa, resultado) */
.modal{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3000;display:grid;place-items:center;background:rgba(27,29,77,.6)}
.cartao{background:var(--papel);border:5px solid var(--tinta);border-radius:40px;box-shadow:0 14px 0 var(--tinta);padding:44px 56px 50px;text-align:center;
animation:entra .32s cubic-bezier(.2,1.3,.4,1)}
@keyframes entra{0%{transform:scale(.7);opacity:0}100%{transform:scale(1);opacity:1}}
.cartao h2{font-size:58px;letter-spacing:-.01em}
.par{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;grid-gap:22px;margin-top:34px}

.aj{width:1160px;text-align:left;padding-top:30px;padding-bottom:30px}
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

.res{min-width:900px;padding:54px 64px 50px}
.res .acima{font-size:44px;letter-spacing:.04em}
.res h2{font-size:112px;margin-top:22px;white-space:nowrap}
.res h2 .tag{display:inline-block;background:var(--verde);color:var(--papel);border:6px solid var(--tinta);border-radius:26px;box-shadow:0 9px 0 var(--tinta);padding:4px 28px 10px;transform:rotate(-3deg)}
.res .abaixo{font-size:34px;margin-top:30px;letter-spacing:.03em}
.res.perdeu .acima{color:var(--vermelho)}
.res.perdeu h2{font-size:92px}
.res .par{margin-top:44px}
.desfazer{margin-top:30px;font-size:22px;letter-spacing:.05em;opacity:.6;text-decoration:underline;text-underline-offset:.2em;padding:8px 14px}

@media (prefers-reduced-motion:reduce){
.jz.chama,.relogio.aperto,.anel{animation:none}
}
`;
