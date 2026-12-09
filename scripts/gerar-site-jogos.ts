/**
 * Gera o site dos jogos (pasta site-jogos), que vai para o ar num projeto próprio da Vercel
 * (Root Directory = site-jogos, sem build) em jogos.omocodoteamo.com.br.
 *
 * Rodar de novo sempre que mexer no jogo e fazer commit do que mudar em site-jogos:
 *   npm run site:jogos
 *
 * A capa (capa-orgaos.jpg, a imagem que aparece quando alguém manda o link) é uma foto da
 * abertura do jogo em 1200 x 630 e não é gerada aqui.
 */
import { copyFileSync, mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { paginaJogoOrgaos } from "../src/lib/jogos/orgaos/render";

const raiz = join(__dirname, "..");
const pasta = join(raiz, "site-jogos");
mkdirSync(pasta, { recursive: true });

const html = paginaJogoOrgaos();
writeFileSync(join(pasta, "orgaos.html"), html);
copyFileSync(join(raiz, "public", "icon.svg"), join(pasta, "icon.svg"));

console.log(`site-jogos/orgaos.html (${Math.round(Buffer.byteLength(html) / 1024)} KB) e site-jogos/icon.svg prontos`);
