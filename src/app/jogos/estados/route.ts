import { paginaJogoEstados } from "@/lib/jogos/estados/render";

// Jogo "Por R$ 1.000 você acha 10 estados no mapa?".
// Fica fora do layout raiz (que consulta o banco) e é gerado no build:
// a Vercel serve o HTML pronto direto do CDN, sem depender de banco nem de função.
export const dynamic = "force-static";

export function GET() {
  return new Response(paginaJogoEstados(), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
