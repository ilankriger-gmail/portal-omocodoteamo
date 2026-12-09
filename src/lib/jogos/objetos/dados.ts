// Níveis do jogo dos objetos: quanto de cada faixa (fácil, médio, difícil) entra na rodada.
// A rodada sempre vai do mais fácil ao mais difícil; dentro de cada faixa a ordem é sorteada.

export type NivelJogo = { id: string; nome: string; obs: string; mistura: [number, number, number] };

export const NIVEIS: NivelJogo[] = [
  { id: "facil", nome: "Fácil", obs: "Quase só os conhecidos: disquete, fita cassete, telefone de disco…", mistura: [0.5, 0.4, 0.1] },
  { id: "medio", nome: "Médio", obs: "Começa pelos conhecidos e termina com os mais difíceis.", mistura: [0.3, 0.4, 0.3] },
  { id: "dificil", nome: "Difícil", obs: "Quase só os difíceis: mata-borrão, tira-botas, ovo de cerzir…", mistura: [0.1, 0.3, 0.6] },
];
