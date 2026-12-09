import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { ESQUEMA_JUIZ, MODELO_JUIZ, lerVeredicto, promptJuiz } from "@/lib/jogos/casa/juiz";

// Juiz do jogo da casa (/jogos/casa): recebe o desenho (PNG) e a IA diz se tem telhado, porta e
// 2 janelas. Precisa da variável ANTHROPIC_API_KEY; sem ela (ou se a IA falhar) responde com erro e o
// jogo volta para quem grava conferir na mão.
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const maxDuration = 60;

// Desenho em base64: uns 20 a 60 KB; acima disto nem é o jogo.
const MAX_BASE64 = 1_500_000;

// Limite por IP (o jogo pede uma vez por pessoa que desenha) e por instância, só para segurar abuso.
const POR_IP = 20;
const JANELA_IP_MS = 10 * 60 * 1000;
const POR_HORA = 300;
const pedidosPorIp = new Map<string, number[]>();
let pedidosNaHora: number[] = [];

function podePedir(ip: string): boolean {
  const agora = Date.now();
  pedidosNaHora = pedidosNaHora.filter((t) => agora - t < 60 * 60 * 1000);
  if (pedidosNaHora.length >= POR_HORA) return false;
  const lista = (pedidosPorIp.get(ip) || []).filter((t) => agora - t < JANELA_IP_MS);
  if (lista.length >= POR_IP) {
    pedidosPorIp.set(ip, lista);
    return false;
  }
  lista.push(agora);
  pedidosPorIp.set(ip, lista);
  pedidosNaHora.push(agora);
  if (pedidosPorIp.size > 5000) pedidosPorIp.clear();
  return true;
}

// Só a página do próprio portal usa: pedido de outro site (com Origin de fora) é recusado.
function mesmaOrigem(req: Request): boolean {
  const origem = req.headers.get("origin");
  if (!origem) return true;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return !!host && new URL(origem).host === host;
  } catch {
    return false;
  }
}

let cliente: Anthropic | null = null;
function anthropic(): Anthropic {
  // o jogo espera no máximo uns 30 s antes de deixar quem grava conferir na mão
  if (!cliente) cliente = new Anthropic({ timeout: 25_000, maxRetries: 1 });
  return cliente;
}

function erro(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return erro("IA não configurada", 503);
  if (!mesmaOrigem(req)) return erro("Origem não permitida", 403);

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "?";
  if (!podePedir(ip)) return erro("Muitos pedidos. Tente daqui a pouco.", 429);

  let corpo: { imagem?: unknown; umTraco?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return erro("Pedido inválido", 400);
  }
  const imagem = typeof corpo.imagem === "string" ? corpo.imagem.replace(/^data:image\/png;base64,/, "") : "";
  // PNG em base64 começa sempre com "iVBORw0KGgo"
  if (!imagem.startsWith("iVBORw0KGgo") || imagem.length > MAX_BASE64 || !/^[A-Za-z0-9+/]+=*$/.test(imagem)) {
    return erro("Imagem inválida", 400);
  }
  const umTraco = corpo.umTraco === true;

  try {
    const resposta = await anthropic().beta.messages.create({
      model: MODELO_JUIZ,
      max_tokens: 4096,
      // Se o modelo recusar o pedido por política, a API tenta de novo no modelo reserva padrão.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: ESQUEMA_JUIZ } },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/png", data: imagem } },
            { type: "text", text: promptJuiz(umTraco) },
          ],
        },
      ],
    });
    if (resposta.stop_reason === "refusal") return erro("A IA não quis julgar", 502);
    const bloco = resposta.content.find((b) => b.type === "text");
    let lido: unknown = null;
    try {
      lido = bloco && bloco.type === "text" ? JSON.parse(bloco.text) : null;
    } catch {
      lido = null;
    }
    const veredicto = lerVeredicto(lido);
    if (!veredicto) return erro("Resposta da IA fora do formato", 502);
    return NextResponse.json(veredicto, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return erro("IA ocupada", 429);
    if (e instanceof Anthropic.APIConnectionTimeoutError) return erro("A IA demorou demais", 504);
    if (e instanceof Anthropic.APIError) {
      console.error("Juiz da casa: erro da API", e.status, e.message);
      return erro("A IA não respondeu", 502);
    }
    console.error("Juiz da casa: erro", e);
    return erro("A IA não respondeu", 500);
  }
}
