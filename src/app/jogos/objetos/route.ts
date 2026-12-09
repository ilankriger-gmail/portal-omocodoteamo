import { paginaJogoObjetos } from "@/lib/jogos/objetos/render";

// Jogo de gravação "R$ 100 para cada objeto antigo que você souber pra que serve": HTML puro,
// gerado no build, sem banco e fora do layout raiz (ver src/lib/jogos/objetos).
export const dynamic = "force-static";

export function GET() {
  return new Response(paginaJogoObjetos(), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
