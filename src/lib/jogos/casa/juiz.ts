// O juiz do jogo da casa: a IA olha o desenho e diz se tem telhado, porta e 2 janelas.
// Usado pela rota /api/jogos/casa/julgar (no portal). O mesmo pedido serve para a versão de teste
// publicada como página do Claude, que pergunta ao Claude direto do navegador.

export const MODELO_JUIZ = "claude-opus-5-5";

/** O que a IA responde. Ganha quem tem telhado, porta e pelo menos 2 janelas. */
export type VeredictoJuiz = {
  /** o que a IA viu, em poucas palavras (ajuda a IA a olhar com calma; não aparece no jogo) */
  descricao: string;
  telhado: boolean;
  porta: boolean;
  /** quantas janelas dá para reconhecer */
  janelas: number;
};

/** Formato da resposta (JSON Schema), para a saída estruturada da API. */
export const ESQUEMA_JUIZ = {
  type: "object",
  properties: {
    descricao: { type: "string", description: "O que dá para ver no desenho, em até 15 palavras." },
    telhado: { type: "boolean" },
    porta: { type: "boolean" },
    janelas: { type: "integer", description: "Quantas janelas dá para reconhecer." },
  },
  required: ["descricao", "telhado", "porta", "janelas"],
  additionalProperties: false,
} as const;

/**
 * O pedido para a IA. `umTraco` = a casa foi feita sem tirar o dedo da tela (aí as partes aparecem
 * ligadas por linhas a mais, que fazem parte da regra).
 */
export function promptJuiz(umTraco: boolean): string {
  const jeito = umTraco
    ? "A pessoa desenhou com o dedo, na tela do celular, num traço só, sem tirar o dedo da tela. Por isso as linhas são tremidas e as partes da casa aparecem ligadas por linhas a mais (para ir de uma parte à outra): isso faz parte da regra e não conta contra."
    : "A pessoa desenhou com o dedo, na tela do celular, então as linhas são tremidas e os cantos nem sempre fecham.";
  return [
    "Você é o juiz de um jogo gravado na rua: a pessoa tinha que desenhar uma casa e ganha dinheiro se a casa estiver completa.",
    jeito,
    "A imagem é o desenho: tinta escura sobre fundo branco.",
    "",
    "A casa tem que ter:",
    "1. Telhado: a parte de cima da casa, por cima das paredes (em geral um triângulo, mas pode ser outro formato).",
    "2. Porta: uma forma (retângulo, arco...) que encosta na linha de baixo da casa, no chão, ou fica bem embaixo na parede.",
    "3. Janelas: pelo menos 2 formas (quadrado, retângulo, círculo...) nas paredes ou no telhado, separadas da porta.",
    "",
    "Seja justo com um desenho feito com o dedo: linhas tortas, cantos abertos e linhas que se cruzam são normais, e forma meio aberta que dá para reconhecer vale.",
    "Mas só conte o que dá para reconhecer de verdade: não invente porta nem janela, e uma forma só não vale como porta e janela ao mesmo tempo.",
    "Se o desenho não parece uma casa (rabisco, só linhas soltas), tudo é falso e janelas é 0.",
    "",
    'Responda só com um objeto JSON, sem mais nada: {"descricao": "o que você vê, em até 15 palavras", "telhado": true ou false, "porta": true ou false, "janelas": número de janelas}',
  ].join("\n");
}

/** Confere o que veio da IA. Devolve null se não estiver no formato. */
export function lerVeredicto(x: unknown): VeredictoJuiz | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (typeof o.telhado !== "boolean" || typeof o.porta !== "boolean") return null;
  const janelas = typeof o.janelas === "number" ? o.janelas : Number(o.janelas);
  if (!Number.isFinite(janelas)) return null;
  return {
    descricao: typeof o.descricao === "string" ? o.descricao.slice(0, 200) : "",
    telhado: o.telhado,
    porta: o.porta,
    janelas: Math.max(0, Math.min(20, Math.round(janelas))),
  };
}
