import { paginaJogoCasa } from "@/lib/jogos/casa/render";

// Jogo de gravação "Por R$ 500 você desenha uma casa sem passar por cima da linha?": HTML puro, gerado no
// build, sem banco e fora do layout raiz (ver src/lib/jogos/casa).
export const dynamic = "force-static";

export function GET() {
  return new Response(paginaJogoCasa(), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
