// Faixas de dificuldade dos estados no jogo do mapa. É uma escolha editorial: quanto as pessoas
// costumam acertar cada estado num mapa sem nomes (os grandes e famosos são fáceis; os pequenos do
// Nordeste e os do Norte, difíceis). O Distrito Federal não entra no sorteio: só aparece quando a
// pessoa nasceu lá.
export const FAIXAS: Record<"facil" | "medio" | "dificil", string[]> = {
  facil: ["AM", "PA", "BA", "MG", "SP", "RJ", "RS", "MT"],
  medio: ["PR", "SC", "GO", "MS", "CE", "PE", "MA", "ES", "TO"],
  dificil: ["AC", "RO", "RR", "AP", "PI", "RN", "PB", "AL", "SE"],
};

// Quanto de cada faixa (fácil, médio, difícil) entra no sorteio, por nível do jogo.
export const NIVEIS: { id: string; nome: string; mistura: [number, number, number]; obs: string }[] = [
  { id: "facil", nome: "Fácil", mistura: [0.6, 0.4, 0], obs: "Mais estados conhecidos, como Bahia, São Paulo e Amazonas." },
  {
    id: "medio",
    nome: "Médio",
    mistura: [0.3, 0.4, 0.3],
    obs: "Mistura fáceis (Bahia, São Paulo), médios (Paraná, Goiás) e difíceis (Sergipe, Rondônia).",
  },
  { id: "dificil", nome: "Difícil", mistura: [0.1, 0.4, 0.5], obs: "Mais estados pequenos e confusos, como Sergipe, Alagoas e Rondônia." },
];
