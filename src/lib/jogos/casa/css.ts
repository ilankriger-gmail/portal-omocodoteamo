// Estilo do jogo da casa (desenhar sem passar por cima da linha). Mesma linguagem visual dos outros jogos:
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
/* o maior possível: de cima a baixo do palco, do painel até a borda da direita */
#quadro{position:absolute;top:16px;bottom:28px;left:var(--cx,376px);width:var(--cw,1384px);z-index:2;background:var(--papel);border:5px solid var(--tinta);
border-radius:44px;box-shadow:0 12px 0 var(--tinta)}
#folha{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;border-radius:39px;
background-image:radial-gradient(circle,rgba(27,29,77,.14) 2.4px,rgba(27,29,77,0) 3.2px);background-size:50px 50px;background-position:center}
#tela{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
.dica{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;
pointer-events:none;opacity:.17;text-align:center;transition:opacity .25s}
.dica svg{width:140px;height:140px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.dica b{font-size:86px;letter-spacing:.01em}
.dica span{font-size:34px;letter-spacing:.06em}
.dica span+span{margin-top:-10px}
#quadro.riscado .dica,.palco.revendo .dica{opacity:0}
/* a IA conferindo: uma faixa azul passa pela folha, de cima a baixo */
.scan{position:absolute;left:0;top:0;width:100%;height:24%;display:none;pointer-events:none;border-bottom:5px solid var(--foco);
background:linear-gradient(to bottom,rgba(47,109,246,0),rgba(47,109,246,.1) 60%,rgba(47,109,246,.32));animation:scan 1.5s ease-in-out infinite alternate}
.palco.conferindo .scan{display:block}
@keyframes scan{0%{transform:translateY(-100%)}100%{transform:translateY(417%)}}
#marcas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
/* onde passou por cima: um círculo vermelho pulsando */
.anel{position:absolute;border:9px solid var(--vermelho);border-radius:50%;transform:translate(-50%,-50%);animation:anel 1.1s ease-in-out infinite}
@keyframes anel{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.16)}}
/* onde encostou ou cruzou (pode): um círculo verde que some */
.toque{position:absolute;border:6px solid var(--verde);border-radius:50%;transform:translate(-50%,-50%);opacity:0;animation:toque .8s ease-out}
@keyframes toque{0%{transform:translate(-50%,-50%) scale(.45);opacity:1}100%{transform:translate(-50%,-50%) scale(1.2);opacity:0}}
/* carimbo no canto: "Passou por cima!", "Sem passar por cima!", "Tempo!", "Valeu!" ou "Faltou!" */
.selo{position:absolute;right:30px;top:30px;z-index:4;padding:14px 26px 18px;border:6px solid var(--tinta);border-radius:22px;box-shadow:0 8px 0 var(--tinta);
font-size:66px;letter-spacing:.02em;white-space:nowrap;text-align:center;transform:rotate(7deg);pointer-events:none;animation:carimbo .42s cubic-bezier(.2,1.5,.4,1)}
.selo.duas{font-size:54px;line-height:1.04;padding:14px 28px 16px}
.selo.ok{background:var(--verde);color:var(--papel)}
.selo.no{background:var(--vermelho);color:var(--papel)}
.selo.tempo{background:var(--papel);color:var(--vermelho);border-color:var(--vermelho);box-shadow:0 8px 0 var(--vermelho)}
@keyframes carimbo{0%{transform:rotate(7deg) scale(2.2);opacity:0}100%{transform:rotate(7deg) scale(1);opacity:1}}

/* ------------------------------------------------ painel */
/* Estreito (uns 16% da largura, de 330 a 400): a folha fica com o resto. Tudo empilhado: prêmio,
   relógio, o que tem que ter e, embaixo, os botões. */
#painel{position:absolute;left:18px;top:0;bottom:0;width:var(--pw,340px);z-index:3;display:flex;flex-direction:column;justify-content:space-between;gap:14px;padding:20px 0 30px}
.topo-painel{display:flex;flex-direction:column;gap:16px}
.premio{background:var(--verde);color:var(--papel);border:4px solid var(--tinta);border-radius:22px;box-shadow:0 7px 0 var(--tinta);padding:11px 16px 14px;
text-align:center;transform:rotate(-2deg);transition:background-color .2s}
.premio span{display:block;font-size:20px;letter-spacing:.1em}
.premio b{display:inline-block;margin-top:6px;font-size:54px;white-space:nowrap;font-variant-numeric:tabular-nums}
.premio.perdeu{background:var(--vermelho)}
.premio.perdeu b{text-decoration:line-through;text-decoration-thickness:.08em}
.premio.bate{animation:bate .5s cubic-bezier(.2,1.5,.4,1)}
@keyframes bate{0%{transform:rotate(-2deg) scale(1)}40%{transform:rotate(-2deg) scale(1.12)}100%{transform:rotate(-2deg) scale(1)}}
.relogio{height:80px;background:var(--papel);border:5px solid var(--tinta);border-radius:40px;box-shadow:0 7px 0 var(--tinta);
display:flex;align-items:center;justify-content:center;gap:12px;transform:rotate(1.5deg)}
.relogio svg{width:42px;height:42px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.relogio b{font-size:56px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.relogio span{font-size:18px;letter-spacing:.12em;margin-top:14px}
.relogio.aperto{background:var(--vermelho);color:var(--papel);animation:aperto 1s ease-in-out infinite}
.relogio.zerado{background:var(--vermelho);color:var(--papel)}
.relogio.parado{opacity:.45}
@keyframes aperto{0%,100%{transform:rotate(1.5deg) scale(1)}50%{transform:rotate(1.5deg) scale(1.07)}}

/* o que a casa tem que ter, e as regras */
.lista{background:var(--papel);border:5px solid var(--tinta);border-radius:30px;box-shadow:0 9px 0 var(--tinta);padding:18px 20px 20px;transition:background-color .2s}
.lista.julga{background:var(--ouro)}
.rot-p{display:block;font-size:21px;letter-spacing:.1em;opacity:.65;white-space:nowrap}
.lista.julga .rot-p,.lista.ia .rot-p{opacity:1}
.itens{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:10px}
.itens li{display:flex;align-items:center;gap:.3em;font-size:44px;line-height:1;white-space:nowrap;transition:color .2s}
.itens li span{display:inline-block}
/* a bolinha de cada item; quando a IA confere, vira certo (verde) ou errado (vermelho) */
.ck{flex:none;position:relative;width:.7em;height:.7em;border-radius:50%;background:radial-gradient(circle,currentColor 0 .12em,transparent .13em)}
.ck svg{position:absolute;left:14%;top:14%;width:72%;height:72%;display:none;fill:none;stroke:var(--papel);stroke-width:4.2;stroke-linecap:round;stroke-linejoin:round}
.itens li.sim .ck,.itens li.nao .ck{border:.06em solid var(--tinta);animation:marca .36s cubic-bezier(.2,1.6,.4,1)}
.itens li.sim .ck{background:var(--verde)}
.itens li.nao .ck{background:var(--vermelho)}
.itens li.sim .ck svg:first-child,.itens li.nao .ck svg:last-child{display:block}
.itens li.nao{color:var(--vermelho)}
@keyframes marca{0%{transform:scale(.2)}100%{transform:scale(1)}}
/* a IA conferindo: as bolinhas piscam uma depois da outra */
.lista.ia .ck{animation:pisca 1.05s ease-in-out infinite}
.lista.ia li:nth-child(2) .ck{animation-delay:.35s}
.lista.ia li:nth-child(3) .ck{animation-delay:.7s}
@keyframes pisca{0%,100%{transform:scale(1);opacity:1}35%{transform:scale(1.9);opacity:.35}}
.leis{display:grid;gap:9px;margin-top:16px;padding-top:14px;border-top:4px dashed var(--linha);font-size:21px}
.lista.julga .leis{display:none}
.lei{display:flex;align-items:center;gap:.45em;letter-spacing:.02em;line-height:1.08}
.lei svg{width:1.5em;height:1.5em;flex:none;padding:.2em;border:3px solid var(--tinta);border-radius:50%;fill:none;stroke:currentColor;stroke-width:3.6;
stroke-linecap:round;stroke-linejoin:round}
.lei.ok svg{background:var(--certo)}
.lei.no svg{background:var(--erro)}
.lei.um svg{background:var(--ouro);stroke-width:2.4}
.lista-nota{margin-top:14px;font-size:20px;line-height:1.2;letter-spacing:.02em;text-transform:none;font-weight:800}

/* botões de baixo: "Pronto" (ou "Tirou o dedo, acabou") enquanto desenha; "Conferindo" enquanto a
   IA confere; "Valeu!" e "Faltou" quando quem grava confere; "Próxima pessoa" no fim. Acima deles,
   às vezes, um botão menor ("Voltar a desenhar" ou "Rever o desenho"). */
.base-painel{display:flex;flex-direction:column;gap:18px}
.extra{display:none}
.extra.on{display:flex}
.tr{flex:1;min-width:0;height:64px;border:4px solid var(--tinta);border-radius:20px;background:var(--papel);box-shadow:0 6px 0 var(--tinta);font-size:26px;
display:inline-flex;align-items:center;justify-content:center;gap:.35em;padding:0 10px;transition:transform .08s,box-shadow .08s}
.tr:active{transform:translateY(5px);box-shadow:0 1px 0 var(--tinta)}
.tr svg{flex:none;width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.tr span{display:inline-block;white-space:nowrap}
.acao{display:flex;flex-wrap:wrap;align-items:center;gap:18px 12px}
.jz{flex:1;min-width:0;height:104px;border:5px solid var(--tinta);border-radius:28px;box-shadow:0 9px 0 var(--tinta);font-size:42px;letter-spacing:.01em;
align-items:center;justify-content:center;gap:.25em;padding:0 12px;color:var(--papel);transition:transform .08s,box-shadow .08s,opacity .2s}
.jz:active{transform:translateY(7px);box-shadow:0 2px 0 var(--tinta)}
.jz:disabled{opacity:.45;cursor:default}
.jz:disabled:active{transform:none;box-shadow:0 9px 0 var(--tinta)}
.jz svg{flex:none;width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
.jz span{display:inline-block;white-space:nowrap}
.jz-no{background:var(--vermelho)}
.jz-ok{background:var(--verde)}
.jz.chama{animation:chama 1s ease-in-out infinite}
@keyframes chama{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
/* quem grava confere: "Valeu!" sozinho em cima, com a largura toda */
.acao.julga #valeu{order:-1;flex:1 1 100%}
.solta{flex:1;min-width:0;height:104px;border:5px dashed var(--tinta);border-radius:28px;background:rgba(255,255,255,.6);font-size:26px;letter-spacing:.02em;
align-items:center;justify-content:center;gap:.35em;padding:0 12px}
.solta svg{flex:none;width:1.5em;height:1.5em;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.solta span{display:inline-block;white-space:nowrap;line-height:1.1}
.espera{border-style:solid;background:var(--papel)}
.espera svg{stroke:var(--foco);stroke-width:3.2;animation:gira .9s linear infinite}
@keyframes gira{100%{transform:rotate(360deg)}}
#proximo{flex:1;min-width:0;height:104px;padding:0 14px;font-size:40px;line-height:1.08;border-width:5px;border-radius:28px;box-shadow:0 9px 0 var(--tinta)}
#proximo:active{transform:translateY(7px);box-shadow:0 2px 0 var(--tinta)}
#proximo span{display:inline-block;white-space:nowrap}
#pronto,#solta,#espera,#faltou,#valeu,#proximo{display:none}
.acao.desenho:not(.um) #pronto,.acao.desenho.um #solta,.acao.ia #espera,.acao.julga #faltou,.acao.julga #valeu{display:inline-flex}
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
/* sem desenho de exemplo: título, avisos e o botão no meio da tela */
.ini-txt{position:absolute;left:76px;right:76px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
#titulo{font-size:120px;line-height:1.1;letter-spacing:-.015em;white-space:nowrap}
#titulo .tag{display:inline-block;line-height:1;background:var(--verde);color:var(--papel);border:.05em solid var(--tinta);border-radius:.2em;box-shadow:0 .075em 0 var(--tinta);padding:.05em .2em .09em;
margin:0 0 .1em .1em;transform:rotate(-3deg)}
#titulo .faixa{display:inline-block;line-height:1;background:var(--papel);border:.05em solid var(--tinta);border-radius:.2em;box-shadow:0 .075em 0 var(--tinta);padding:.07em .2em .11em;
margin-top:.1em;transform:rotate(-1.5deg)}
.bt-g{height:124px;margin-top:42px;padding:0 60px;font-size:60px;border-width:5px;border-radius:30px;box-shadow:0 10px 0 var(--tinta)}
.bt-g:active{transform:translateY(8px);box-shadow:0 2px 0 var(--tinta)}
.regras{display:flex;flex-wrap:wrap;justify-content:center;gap:.5em;margin-top:44px;font-size:40px}
.regra{display:inline-flex;align-items:center;gap:.4em;height:2.3em;padding:0 .9em 0 .65em;border:.15em solid var(--tinta);border-radius:1.15em;background:var(--papel);
box-shadow:0 .2em 0 var(--tinta);letter-spacing:.05em;white-space:nowrap}
.regra svg{width:1.3em;height:1.3em;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.ini-topo{position:absolute;right:28px;top:28px;z-index:5;display:grid;grid-auto-flow:column;grid-gap:14px;align-items:center}
.mini{height:64px;padding:0 26px;border-radius:32px;background:var(--papel);border:4px solid var(--tinta);box-shadow:0 5px 0 var(--tinta);font-size:23px;letter-spacing:.06em;
transition:transform .08s,box-shadow .08s}
.mini:active{transform:translateY(4px);box-shadow:0 1px 0 var(--tinta)}

/* ------------------------------------------------ cartões (ajustes, pausa, resultado) */
.modal{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3000;display:grid;place-items:center;background:rgba(27,29,77,.6)}
.cartao{background:var(--papel);border:5px solid var(--tinta);border-radius:40px;box-shadow:0 14px 0 var(--tinta);padding:44px 56px 50px;text-align:center;
animation:entra .32s cubic-bezier(.2,1.3,.4,1)}
@keyframes entra{0%{transform:scale(.7);opacity:0}100%{transform:scale(1);opacity:1}}
.cartao h2{font-size:58px;letter-spacing:-.01em}
.par{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;grid-gap:22px;margin-top:34px}

.aj{width:1160px;text-align:left;padding-top:28px;padding-bottom:30px}
.aj-topo{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.abas{display:flex;gap:6px;padding:6px;border-radius:22px;background:var(--linha)}
.aba{height:60px;padding:0 30px;border-radius:16px;font-size:26px;letter-spacing:.06em}
.aba.on{background:var(--tinta);color:var(--ouro)}
.paineis{display:grid}
.painel{grid-area:1/1}
.painel.fora{visibility:hidden}
.passo.off{opacity:.35;pointer-events:none}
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
.res .acima{max-width:1000px;margin:0 auto;font-size:44px;line-height:1.1;letter-spacing:.04em}
.res h2{font-size:112px;margin-top:22px;white-space:nowrap}
.res h2 .tag{display:inline-block;background:var(--verde);color:var(--papel);border:6px solid var(--tinta);border-radius:26px;box-shadow:0 9px 0 var(--tinta);padding:4px 28px 10px;transform:rotate(-3deg)}
.res .abaixo{font-size:34px;margin-top:30px;letter-spacing:.03em}
.res.perdeu .acima{color:var(--vermelho)}
.res.perdeu h2{font-size:92px}
.res .par{margin-top:44px}
.res .prox{margin-top:34px;padding-top:30px;border-top:4px dashed var(--linha);font-size:36px;letter-spacing:.02em;white-space:nowrap}
.res .prox .tag{display:inline-block;margin-left:.45em;padding:.06em .45em .16em;font-size:1.35em;background:var(--verde);color:var(--papel);
border:5px solid var(--tinta);border-radius:20px;box-shadow:0 7px 0 var(--tinta);transform:rotate(-2deg)}
.desfazer{margin-top:30px;font-size:22px;letter-spacing:.05em;opacity:.6;text-decoration:underline;text-underline-offset:.2em;padding:8px 14px}
.desfazer+.desfazer{margin-top:6px}

@media (prefers-reduced-motion:reduce){
.jz.chama,.relogio.aperto,.anel,.lista.ia .ck{animation:none}
.scan{animation-duration:3s}
}
`;
