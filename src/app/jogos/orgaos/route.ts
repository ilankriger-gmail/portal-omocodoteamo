import { paginaJogoOrgaos } from "@/lib/jogos/orgaos/render";

// Jogo "Você coloca os órgãos no lugar certo?" (com ?gravar=1, a versão de gravação valendo dinheiro).
// O mesmo HTML vira o site próprio dos jogos (pasta site-jogos, gerada por scripts/gerar-site-jogos.ts).
// Fica fora do layout raiz (que consulta o banco) e é gerado no build:
// a Vercel serve o HTML pronto direto do CDN, sem depender de banco nem de função.
export const dynamic = "force-static";

export function GET() {
  return new Response(paginaJogoOrgaos(), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
