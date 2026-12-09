# Portal da Transparência - Documentação para Claude Code

## Visão Geral

O **Portal da Transparência** é uma aplicação web para o projeto "O Moço do Te Amo" que gerencia campanhas de arrecadação (vaquinhas), exibe perfis sociais oficiais e permite inscrições de pessoas que precisam de ajuda.

**URL de Produção:** https://portal.omocodoteamo.com.br

---

## Stack Tecnológica

| Tecnologia | Versão | Uso |
|------------|--------|-----|
| Next.js | 14.2.35 | Framework React com SSR |
| React | 18 | Biblioteca UI |
| TypeScript | 5 | Tipagem estática |
| Tailwind CSS | 3.4.1 | Estilização |
| Prisma | 5.22.0 | ORM para PostgreSQL |
| PostgreSQL | - | Banco de dados (Neon em prod) |
| NextAuth | 4.24.13 | Autenticação |
| Cloudinary | - | Upload de imagens |
| Puppeteer | 24.34.0 | Web scraping |
| Anthropic SDK | 1.19.0 | IA que confere o desenho no jogo da casa |

---

## Estrutura de Pastas

```
/portal
├── /src
│   ├── /app                    # Páginas e rotas Next.js (App Router)
│   │   ├── /(public)           # Páginas públicas (/, /vaquinhas, /quem-somos, etc.)
│   │   ├── /(protected)/admin  # Páginas admin (requer autenticação)
│   │   └── /api                # Endpoints da API
│   ├── /components
│   │   ├── /admin              # Componentes do painel admin
│   │   ├── /ui                 # Componentes UI reutilizáveis
│   │   └── /providers          # Providers (Auth, Theme)
│   ├── /lib
│   │   ├── /scrapers           # Web scrapers para redes sociais
│   │   ├── prisma.ts           # Cliente Prisma
│   │   ├── auth.ts             # Configuração NextAuth
│   │   ├── parceiro.ts         # Dados do parceiro Vakinha
│   │   └── slug.ts             # Geração de slugs únicos
│   └── /types                  # Definições de tipos TypeScript
├── /prisma
│   ├── schema.prisma           # Schema do banco de dados
│   └── seed.ts                 # Script de seed inicial
├── /scripts                    # Scripts de utilidade
└── /public                     # Arquivos estáticos
```

---

## Banco de Dados (Prisma Schema)

### Modelos Principais

```prisma
Config          # Configurações globais (biografia, banners, analytics)
User            # Usuários admin
Vaquinha        # Campanhas de arrecadação
Atualizacao     # Atualizações de campanhas (fotos, vídeos, textos)
VaquinhaApoiada # Campanhas externas apoiadas
PerfilSocial    # Perfis (ex: "O Moço do Te Amo", "NextLevelDJ")
RedeSocial      # Redes de cada perfil (Instagram, TikTok, YouTube)
Inscricao       # Inscrições de pessoas pedindo ajuda
Denuncia        # Denúncias de perfis falsos
FAQ             # Perguntas frequentes
LinkSocial      # Links do footer
FonteRenda      # Fontes de renda (transparência)
```

### Status e Enums

```prisma
VaquinhaStatus: ATIVA | ENCERRADA
InscricaoStatus: PENDENTE | ANALISANDO | APROVADA | RECUSADA
TipoAtualizacao: TEXTO | FOTO | VIDEO | COMPROVANTE | GALERIA | INSTAGRAM
```

---

## Páginas

### Públicas (`/(public)`)

| Rota | Descrição |
|------|-----------|
| `/` | Homepage com banner, vaquinha destaque e secundárias |
| `/vaquinhas` | Lista de todas as vaquinhas |
| `/vaquinhas/[slug]` | Detalhes de uma vaquinha |
| `/vaquinhas-apoiadas` | Campanhas apoiadas pelo portal |
| `/quem-somos` | Perfis oficiais e fontes de renda |
| `/participar` | Formulário de inscrição |
| `/duvidas` | FAQ |
| `/denunciar` | Denunciar perfis falsos |
| `/links` | Agregador de links (também em `links.omocodoteamo.com.br`) |
| `/jogos/orgaos` | Jogo "órgãos no lugar certo": versão do público (também no site dos jogos) e, com `?gravar=1`, a de gravação (página avulsa, fora do menu) |
| `/jogos/estados` | Jogo de gravação "ache 10 estados no mapa" (página avulsa, fora do menu) |
| `/jogos/objetos` | Jogo de gravação "R$ 100 por objeto antigo que você souber pra que serve" (página avulsa, fora do menu) |
| `/jogos/casa` | Jogo de gravação "desenhe uma casa sem passar por cima da linha" (página avulsa, fora do menu) |

### Admin (`/(protected)/admin`)

| Rota | Descrição |
|------|-----------|
| `/admin` | Dashboard |
| `/admin/vaquinhas` | CRUD de vaquinhas |
| `/admin/vaquinhas/[id]/atualizacoes` | Gerenciar atualizações |
| `/admin/config` | Configurações (biografia, banner) |
| `/admin/redes` | Perfis e redes sociais |
| `/admin/inscricoes` | Ver/gerenciar inscrições |
| `/admin/denuncias` | Ver denúncias |
| `/admin/faqs` | Gerenciar FAQ |
| `/admin/usuarios` | Gerenciar usuários admin |
| `/admin/agregador` | Editar o agregador de links |

---

## APIs

### Padrão de Rotas

```typescript
// Todas as APIs usam:
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

// Autenticação em rotas protegidas:
const session = await getServerSession(authOptions);
if (!session) return NextResponse.json({ message: "Não autorizado" }, { status: 401 });
```

### Endpoints Principais

| Método | Rota | Descrição |
|--------|------|-----------|
| GET/POST | `/api/vaquinhas` | Listar/criar vaquinhas |
| GET/PUT/DELETE | `/api/vaquinhas/[id]` | CRUD vaquinha |
| POST | `/api/vaquinhas/[id]/atualizacoes` | Criar atualização |
| GET/POST | `/api/inscricoes` | Inscrições |
| GET/POST | `/api/denuncias` | Denúncias |
| GET/PUT | `/api/config` | Configurações globais |
| POST | `/api/upload` | Upload para Cloudinary |
| GET | `/api/parceiro` | Dados do perfil Vakinha |
| POST | `/api/jogos/casa/julgar` | A IA confere o desenho do jogo da casa (público, com limite por IP) |

---

## Padrões de Código

### Server Components (Padrão)

```typescript
// Páginas são Server Components por padrão
export const dynamic = 'force-dynamic';

async function getData() {
  const data = await prisma.model.findMany();
  return data;
}

export default async function Page() {
  const data = await getData();
  return <ClientComponent data={data} />;
}
```

### Tratamento de Erros

```typescript
async function getData() {
  try {
    const data = await prisma.model.findFirst();
    return { data, error: null };
  } catch (error) {
    console.error("Erro:", error);
    return { data: null, error };
  }
}
```

### Autenticação

```typescript
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Em API routes
const session = await getServerSession(authOptions);
if (!session) {
  return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
}
```

---

## Variáveis de Ambiente

### Obrigatórias

```env
DATABASE_URL="postgresql://..."      # Conexão PostgreSQL
NEXTAUTH_URL="http://localhost:3000" # URL da aplicação
NEXTAUTH_SECRET="..."                # Secret para JWT
```

### Opcionais

```env
ADMIN_EMAIL="admin@..."              # Email do admin inicial (seed)
ADMIN_PASSWORD="..."                 # Senha do admin inicial (seed)
CRON_SECRET="..."                    # Token para cron jobs
ANTHROPIC_API_KEY="..."              # IA que confere o desenho no jogo da casa (sem ela, quem grava confere)
NEXT_PUBLIC_GA_ID="G-..."            # Google Analytics
```

### Cloudinary (para uploads)

```env
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
```

---

## Comandos Úteis

### Desenvolvimento

```bash
npm run dev          # Iniciar servidor dev (port 3000)
npm run build        # Build de produção
npm run start        # Iniciar servidor de produção
```

### Banco de Dados

```bash
npm run db:push      # Sincronizar schema com banco
npm run db:studio    # Abrir Prisma Studio (GUI)
npm run db:seed      # Popular banco com dados iniciais
```

### Utilitários

```bash
npm run update-followers  # Atualizar contagem de seguidores
npm run lint              # Verificar erros de código
```

---

## Problemas Comuns e Soluções

### Erro "Can't reach database"

**Causa:** PostgreSQL não está rodando ou DATABASE_URL incorreta.

**Solução:**
1. Verificar se PostgreSQL está rodando
2. Verificar credenciais no `.env.local`
3. Em desenvolvimento: usar `localhost:5432`
4. Em produção: usar URL do Neon

### Erro de fetch para localhost:3001

**Causa:** Código antigo usando URL hardcoded.

**Solução:** Usar funções diretas do Prisma ou módulos em `/lib` em vez de fetch para APIs internas.

### Imagens não carregam

**Causa:** Domínio não configurado no `next.config.mjs`.

**Solução:** Adicionar domínio em `images.remotePatterns`.

---

## Web Scraping

Os scrapers em `/lib/scrapers` buscam contagem de seguidores de redes sociais:

- `instagram.ts` - Instagram
- `youtube.ts` - YouTube
- `tiktok.ts` - TikTok
- `facebook.ts` - Facebook
- `threads.ts` - Threads
- `kwai.ts` - Kwai

**Uso:**
```typescript
import { buscarSeguidores } from "@/lib/scrapers";

const seguidores = await buscarSeguidores("instagram", "usuario");
```

---

## Agregador de Links

Página em `src/app/links/route.ts`: HTML puro (sem React no cliente) gerado por `src/lib/agregador/render.ts`.
Fica fora do layout raiz de propósito (o layout raiz consulta o banco a cada request).

Camadas de resiliência, para aguentar picos:
1. CDN da Vercel (`Vercel-CDN-Cache-Control`: 60s + stale-while-revalidate de 1 dia)
2. Cache de dados do Next (`unstable_cache`, tag `agregador`, invalidada ao publicar no admin)
3. Última versão boa em memória + conteúdo reserva — a página nunca retorna erro

Tabelas: `AgregadorPerfil`, `AgregadorLink`, `AgregadorRede` — criadas automaticamente no primeiro uso
(`garantirTabelas` em `src/lib/agregador/inicial.ts`), sem precisar de `db push`. Enquanto nada é publicado,
a página mostra uma sugestão montada com o perfil "O Moço do Te Amo" e suas redes. Admin salva tudo de uma vez via `PUT /api/agregador`.

Ajustes pontuais de conteúdo feitos por deploy (sem passar pelo admin) ficam em `src/lib/agregador/ajustes.ts`:
cada um roda uma única vez (registrado na tabela `AgregadorAjuste`) e não desfaz edições posteriores do admin.

## Jogo dos Órgãos

Jogo "Você coloca os órgãos no lugar certo?", em `/jogos/orgaos` (`src/app/jogos/orgaos/route.ts`) e no site
próprio dos jogos, **jogos.omocodoteamo.com.br/orgaos** (veja "Site dos Jogos"). Sempre na horizontal: em celular em pé
o palco gira 90°.

O mesmo HTML tem duas versões:

- **Público** (padrão): sem dinheiro na tela. Título sem valor, "Um jogo do Moço do Te Amo" no canto de cima (link para
  links.omocodoteamo.com.br) e, no fim, "12 de 12 / Todos no lugar certo em 48 segundos" (ou "Não foi dessa vez!
  10 de 12"), "Jogar de novo" e **"Desafiar um amigo"**: no celular abre o compartilhar do aparelho; sem isso, copia
  o texto com o link ("Link copiado!"); sem área de transferência, abre o WhatsApp. O link compartilhado é o endereço
  sem nada depois do `?`. Sem escada de prêmio e sem a aba Prêmio nos ajustes.
- **Gravação** (`?gravar=1`): "Por R$ 500 você coloca...", o prêmio na tela e a escada (regras abaixo). Fica guardada
  no aparelho (`localStorage`, chave `jogo-orgaos-modo`): depois de abrir uma vez com `?gravar=1`, o endereço normal
  já abre a de gravação; `?gravar=0` volta para a do público.

HTML puro, fora do layout raiz e gerado no build (`force-static`): estilo, script e desenhos vão embutidos,
sem banco e sem requisição extra. Fica em `src/lib/jogos/orgaos`:

- `arte.ts` — boneco e órgãos em SVG, os lugares (`LUGARES`, com a `zona` aceita de cada órgão) e os níveis (`NIVEIS`), tudo na régua do corpo (640 x 1000)
- `css.ts` — estilo, em px de um "palco" de 1000 de altura que o script escala para caber na tela
- `cliente.ts` — script do navegador guardado como texto (não usar crase nem `${` dentro dele)
- `render.ts` — monta a página

Três ajustes controlam a dificuldade (além do nível), e o padrão é o mais difícil de cada um. O nível padrão é
**Difícil**: 12 peças, os 10 do Médio mais baço e pâncreas.

- **Dicas** — *sem dicas* (padrão): corpo em branco, a peça fica onde foi solta e acerta quem deixar o centro dela
  dentro da `zona` do órgão. *Com bolinhas*: cada "?" marca um lugar e a peça gruda nele.
- **Peças** — *uma por vez* (padrão): as cartas começam viradas, em ordem sorteada; a próxima só vira com a atual no
  corpo e, ao virar, a anterior trava. *Todas juntas*: tudo à mostra e dá para trocar de lugar até conferir.
- **Tamanho** — *todos iguais* (padrão): no corpo cada órgão cabe na mesma caixa (`TAM` em `cliente.ts`, na régua do
  boneco), então o tamanho não entrega o lugar; ao mostrar a resposta (ou "Ver o corpo"), as peças crescem para o
  tamanho de verdade. *Tamanho real*: cada órgão no tamanho do desenho desde o começo.

Regras da gravação: **para ganhar tem que acertar todos** e cada pessoa tem **2 minutos** (padrão; relógio na tela,
avisado na abertura).
Quem erra passa a vez e a **próxima pessoa joga valendo mais**: o prêmio sobe de R$ 100 em R$ 100, de R$ 500 até
R$ 1.000 (e fica no teto). Quem ganha zera a escada. A tela inicial é enxuta de propósito (aparece pequena no
vídeo): só o título com o valor da vez, os avisos "Só 2 minutos" e "Tem que acertar todos" e o botão. O degrau atual
fica no `sessionStorage` da aba (recarregar a página não perde o valor) e pode ser mudado à mão em Ajustes → Prêmio →
"Agora".

Os ajustes (prêmio inicial, quanto sobe, teto, nível, dicas, peças, tamanho, tempo, som) ficam no `localStorage` do aparelho
(chave `jogo-orgaos-5`; as chaves antigas `-4`, `-3` e `-2` são aproveitadas, menos o tempo, e das `-3` e `-2`
também menos o nível) e também valem pelo endereço:
`/jogos/orgaos?premio=500&sobe=100&teto=1000&nivel=dificil&tempo=120&dicas=0&uma=1&igual=1`. A página não tem
`noindex` (é pública): o `canonical` aponta para jogos.omocodoteamo.com.br/orgaos e a imagem do link (`og:image`) é a
`capa-orgaos.jpg` do site dos jogos.

## Site dos Jogos

Site estático, separado do portal, em **jogos.omocodoteamo.com.br** (projeto próprio na Vercel, que publica a pasta
`site-jogos/` deste repositório). Por enquanto só tem o jogo dos órgãos; os outros jogos continuam só no portal.

- `orgaos.html` — o jogo dos órgãos. **Arquivo gerado** por `npm run site:jogos` (`scripts/gerar-site-jogos.ts`):
  rodar de novo e fazer commit sempre que mexer em `src/lib/jogos/orgaos`. Não editar à mão.
- `icon.svg` — cópia de `public/icon.svg` (o script também copia)
- `capa-orgaos.jpg` — a imagem que aparece quando mandam o link (1200 x 630: a abertura do jogo sem os botões do canto)
- `vercel.json` — endereços sem `.html` (`/orgaos`); a raiz leva para `/orgaos`

Para pôr no ar (uma vez, no painel da Vercel): Add New → Project → importar `portal-omocodoteamo` → Root Directory
`site-jogos` (Framework Preset: Other, sem build) → Deploy. Depois, em Settings → Domains, adicionar
`jogos.omocodoteamo.com.br` (se o DNS do domínio não estiver na Vercel, criar o CNAME `jogos` com o valor que a Vercel
mostrar). Daí em diante, cada push na `main` atualiza o site sozinho.

## Jogo dos Estados

Jogo de gravação "Por R$ 1.000 você acha 10 estados no mapa?", em `/jogos/estados`
(`src/app/jogos/estados/route.ts`). Mesmo esquema do Jogo dos Órgãos: HTML puro gerado no build (`force-static`),
sempre na horizontal, sem banco. Fica em `src/lib/jogos/estados`:

- `mapa.ts` — contorno de cada UF (26 estados + DF) já projetado numa régua de 972 x 1000, com o ponto do rótulo.
  **Arquivo gerado** a partir do Natural Earth (domínio público), pelo `bra.topo.json` do pacote npm `datamaps`
  (MIT), simplificado com `topojson-simplify` (8% dos pontos) e rótulos com `polylabel`. Não editar à mão.
- `dados.ts` — faixas de dificuldade dos estados (fácil, médio, difícil) e a mistura de cada nível
- `css.ts`, `cliente.ts` (mesma regra: sem crase nem `${`), `render.ts`

Tela: painel à esquerda e o mapa no resto. O Brasil fica o maior possível: sempre que a largura deixa (celular, deitado
ou em pé, e notebook) ele vai de cima a baixo da tela, com o contorno encostando nas bordas. O encaixe usa a caixa do
Brasil dentro do desenho (`caixa`, calculada em `render.ts`), sem a margem em volta; os nomes crescem junto com o mapa.

Tamanho do mapa: no canto de baixo, à direita (no mar), "+" e "−" aumentam o mapa de 10 em 10%, **até 120%**. Passando
de 100%, as pontas de cima e de baixo ficam cortadas (o corte fica um pouco acima do meio, `MEIO_CORTE`, para Roraima e
Rio Grande do Sul perderem o mesmo tanto; em 120% cada estado ainda mostra uns 60%); para os lados o mapa nunca passa
do espaço dele, então no notebook vai só até uns 113% e no iPad não cresce ("Maior não cabe nesta tela"). Estado com
o ponto fora da tela ganha um ponto novo na parte que aparece (`pontosVisiveis`): é ali que ficam o nome e a sigla.

Regras: aparece o nome de um estado, a pessoa toca no mapa e confirma em "É esse!". **O jogo não diz se acertou**:
o nome fica no estado onde ela tocou (um nome por estado) e segue para o próximo. Depois do último, "Conferir"
revela um por um (os certos primeiro, os errados no fim) e o placar sobe. "Ver resposta" leva cada nome errado
para o estado certo. Se um nome não cabe em cima do estado, ele
vai para o lugar livre mais perto com uma linha até o estado (`arrumarRotulos` em `cliente.ts`).

Tempo: cada pessoa tem **2 minutos** no total (padrão; relógio na tela e "Só 2 minutos" na abertura). Começa com
3, 2, 1, "Valendo!" e para no último "É esse!". Se acabar antes, os que faltaram contam como erro e a conferência
começa sozinha (os que faltaram aparecem juntos, no fim).

Padrão: 10 estados, nível Médio, **sempre sorteados e em ordem sorteada**, sem repetir os da pessoa anterior. O DF
fica dentro de Goiás: tocar nele vale como Goiás, a não ser que a pergunta seja o DF. Nos ajustes ainda dá para fixar
o primeiro (Paraná) e fazer o último ser onde a pessoa nasceu (escolhido antes de começar), mas o padrão é sortear.

Prêmio: **R$ 1.000 para quem acerta os 10, desde a primeira pessoa; 9 acertos levam R$ 200 e 8 acertos, R$ 100**; com
7 ou menos, nada. A escada (8, 9 e 10 acertos) aparece na abertura e no painel, embaixo das bolinhas; na conferência
cada faixa acende quando a pessoa chega nela e apaga quando os erros já não deixam chegar (`marcarEscada`). Nos ajustes
as faixas são "todos", "erra 1" e "erra 2" (com 5 estados: 5, 4 e 3 acertos); zerando as duas de baixo, volta o
"Errou um, perdeu". Opcional (padrão desligado): o prêmio de acertar todos sobe a cada pessoa que não leva os 10, até um
teto (como a escada do jogo dos órgãos; quem leva os 10 zera).

Ajustes (quantos estados, nível, primeiro, último, tempo, som, prêmio e tamanho do mapa) ficam no `localStorage` (chave
`jogo-estados-4`; as antigas `-3`, `-2` e `-1` são aproveitadas, menos o prêmio, e das `-2` e `-1` também menos tempo,
primeiro e último) e valem pelo endereço:
`/jogos/estados?premio=1000&errou1=200&errou2=100&sobe=0&teto=1000&qtd=10&nivel=medio&tempo=120&primeiro=sorteado&nasceu=0&mapa=100`
(`errou1`/`errou2` = quem erra 1 ou 2, `0` = nada; `sobe=100` liga a subida até `teto`; `tempo` em segundos, `0` = sem
tempo; `primeiro=PR` fixa o Paraná; `nasceu=1` pergunta onde a pessoa nasceu; `mapa` = tamanho do mapa, 100 a 120).
A página tem `noindex`.

## Jogo dos Objetos

Jogo de gravação "R$ 100 para cada objeto antigo que você souber pra que serve. São 10.", em `/jogos/objetos`
(`src/app/jogos/objetos/route.ts`). Mesmo esquema dos outros dois: HTML puro gerado no build (`force-static`),
sempre na horizontal, sem banco. Fica em `src/lib/jogos/objetos`:

- `arte.ts` — os 20 objetos desenhados em SVG (régua de 400 x 400, mesmo traço do jogo dos órgãos), cada um com o
  nome, o "pra que serve" (a resposta que aparece na tela) e a faixa (fácil, médio ou difícil)
- `dados.ts` — os níveis e quanto de cada faixa entra em cada um
- `css.ts`, `cliente.ts` (mesma regra: sem crase nem `${`), `render.ts`

Regras: aparece o desenho de um objeto e "Pra que serve?". A pessoa responde e quem grava julga: **Errou** ou
**Acertou**. A resposta (nome e pra que serve) aparece no cartão e cada acerto soma **R$ 100** no "Ganhou". Até tocar
em "Próximo" dá para trocar o julgamento (os dois botões menores, acima dele). No fim: "Ganhou R$ 700 / Acertou 7 de
10", "Ver objetos" (todos, com certo e errado) e "Próxima pessoa".

Tempo: **15 segundos por objeto** (padrão). Começa com 3, 2, 1, "Valendo!"; nos 5 finais o relógio aperta e, ao zerar,
toca o alarme e aparece "Tempo!", mas quem decide se valeu continua sendo quem grava.

Padrão: 10 objetos, nível Médio (3 fáceis, 4 médios e 3 difíceis), sempre do mais fácil ao mais difícil, sorteados
dentro de cada faixa e, quando dá, sem repetir os da pessoa anterior. A abertura mostra três objetos que não estão na
rodada. No notebook: A = acertou, E = errou, Enter = próximo, F = tela cheia.

Ajustes (quantos objetos, nível, tempo, prêmio por objeto e som) ficam no `localStorage` (chave `jogo-objetos-1`) e
valem pelo endereço: `/jogos/objetos?valor=100&qtd=10&nivel=medio&tempo=15&som=1` (`tempo=0` = sem tempo).
A página tem `noindex`.

## Jogo da Casa

Jogo de gravação "Por R$ 500 você desenha uma casa sem passar por cima da linha?", em `/jogos/casa`
(`src/app/jogos/casa/route.ts`). Mesmo esquema dos outros: HTML puro gerado no build (`force-static`), sempre na
horizontal, sem banco. Fica em `src/lib/jogos/casa`: `css.ts`, `cliente.ts` (mesma regra: sem crase nem `${`),
`render.ts` (a página e os ícones em SVG) e `juiz.ts` (o pedido para a IA que confere o desenho).

Tela: a folha branca é o maior possível (pensando no celular deitado): vai de cima a baixo da tela e ocupa tudo menos
um painel estreito à esquerda (uns 16% da largura, de 330 a 400 do palco), com tudo empilhado: prêmio, relógio,
"Tem que ter: telhado, porta, 2 janelas", as regras ("Sem tirar o dedo", "Pode cruzar", "Não pode passar por cima") e,
embaixo, os botões. **Não tem desenho de exemplo** em lugar nenhum (nem na abertura): a pessoa desenha do jeito dela.
O traço tem a mesma grossura na tela em qualquer aparelho (uns 7 px no celular).

Regras: a pessoa desenha **uma casa com telhado, porta e 2 janelas**, **sem tirar o dedo da folha** (padrão: a casa
sai de um traço só; tirou o dedo, acabou; um toque curto, sem querer, não conta). **Pode encostar e pode cruzar uma
linha na outra; não pode passar por cima** de uma linha já feita (nem do próprio traço). Exemplos: fechar o telhado com
um triângulo cuja base volta pelo teto, ou fechar uma porta larga por baixo, em cima do chão. O jogo percebe sozinho:
o traço fica vermelho, um círculo vermelho marca o lugar, aparece "Passou por cima!" e ela perde na hora. No fim, "Ver
desenho" mostra a folha e "Rever o desenho" passa o desenho de novo, traço por traço, em uns 7 segundos. Se o jogo
marcou sem querer (o dedo escorregou), "Foi sem querer? Apagar o último traço" apaga só esse traço, desfaz a subida do
prêmio e a pessoa continua de onde estava. Nos ajustes dá para deixar tirar o dedo ("Pode tirar o dedo"): aí ela
termina com "Pronto" e, enquanto tiver tempo, dá para "Voltar a desenhar".

**A IA dá o resultado**: terminou sem passar por cima (tirou o dedo, "Pronto" ou acabou o tempo), o desenho vira uma
imagem (fundo branco, só a parte desenhada, até 1000 px) e vai para `POST /api/jogos/casa/julgar`
(`src/app/api/jogos/casa/julgar/route.ts`), que pergunta à IA (Claude, com saída em JSON: telhado sim/não, porta
sim/não, quantas janelas). Enquanto isso, uma faixa azul passa pela folha e a lista diz "A IA está conferindo"; a
resposta aparece item por item (certo em verde, errado em vermelho, "Só 1 janela"), com som, e então o resultado
("Casa completa!" ou "Faltou a porta!"). A IA errou: "A IA errou? Trocar para Valeu!" (ou "Faltou") no resultado troca
e a escada do prêmio acompanha (tocar de novo volta). Se a IA não responder em uns 30 segundos (ou der erro, ou não
tiver a chave), quem grava confere: **Faltou** ou **Valeu!**, com o aviso "A IA não respondeu". Na pausa, "Conferir sem
a IA" faz o mesmo na hora. Nos ajustes, "Quem confere: Você" desliga a IA (quem grava confere sempre).

A rota precisa da variável `ANTHROPIC_API_KEY` (na Vercel); sem ela responde 503 e o jogo cai no "quem grava confere".
Ela só aceita PNG (até ~1,5 MB em base64), recusa pedido de outro site (Origin diferente) e segura abuso: 20 pedidos por
IP a cada 10 minutos e 300 por hora por instância. Se a IA recusar o pedido por política, a API tenta de novo num modelo
reserva (o `fallbacks` do servidor). A versão de teste publicada como página do Claude não usa a rota: põe a sua própria
função em `window.JOGO_CASA_IA` (`julgar` recebe o PNG e devolve o veredicto; `preparar` pede a permissão logo ao abrir,
para o pedido não aparecer no meio da gravação).

Como ele vê se passou por cima (`cliente.ts`): cada pedaço de linha já feita fica guardado numa grade de baldes, com a
direção da linha ali, olhando um pouco para trás e um pouco para a frente. A cada passinho do dedo, o jogo vê se ele
está em cima de uma linha (a menos de `PERTO` do meio dela) e indo na direção dela (até uns 15°, `COS_JUNTO`, nas duas
direções guardadas, então canto não conta). Se está, soma o caminho; um pedaço fora (o dedo treme) não zera, só sair de
perto de tudo (`SOLTO`). Passou de `LIMITE`: passou por cima. A ideia: **pegar um pouquinho na linha pode** (cruzar,
fechar uma forma passando um pouco do começo, acompanhar a linha uns milímetros); **perde quem fica em cima dela,
correndo junto**. Chegar de frente na ponta de uma linha só conta depois de passar dela. O próprio traço também conta,
mas cada pedaço só entra na grade quando o dedo já se afastou dele. As medidas vêm do **Rigor**, em vezes a grossura do
traço (em cima / limite): Leve 0,6 / 8, Normal 0,8 / 5 (padrão) e Rígido 0,9 / 3. No Normal, acompanhar a linha por
uns 4 traços de grossura (uns 5 mm no celular) passa e por uns 7 ou mais conta; porta fechada por baixo, em cima do
chão, só conta se for mais larga que uns 6 traços.

Tempo: **2 minutos** (padrão; relógio na tela e "Só 2 minutos" na abertura). Começa com 3, 2, 1, "Valendo!". Se acabar
no meio de um traço, o traço fica, aparece "Tempo!" e a IA confere o que deu tempo de desenhar.

Prêmio: **R$ 500**, e quem perde (passou por cima ou faltou coisa) passa a vez: a **próxima pessoa joga valendo R$ 100
a mais**, até **R$ 1.000** (e fica no teto); quem ganha volta para R$ 500 (a mesma escada do jogo dos órgãos). O
resultado mostra "Próxima pessoa joga valendo R$ X". O degrau atual fica no `sessionStorage` da aba (chave
`jogo-casa-escada`; recarregar a página não perde o valor) e pode ser mudado à mão em Ajustes → Prêmio → "Agora".

Ajustes (duas abas: Jogo = tempo, traço, rigor, quem confere e som; Prêmio = começa, quanto sobe, até quanto e o valor
de agora) ficam no `localStorage` (chave `jogo-casa-3`; a antiga `-2` é aproveitada, menos o traço, que passou a ser
"sem tirar o dedo") e valem pelo endereço:
`/jogos/casa?premio=500&sobe=100&teto=1000&tempo=120&dedo=1&rigor=normal&ia=1&som=1` (`sobe=0` = não sobe; `tempo=0` =
sem tempo; `dedo=0` = pode tirar o dedo; `rigor` = `leve`, `normal` ou `rigido`; `ia=0` = quem grava confere). No
notebook: Enter = começar / pronto / próxima pessoa, V = valeu, X = faltou (também enquanto a IA confere), F = tela
cheia. A página tem `noindex`.

## Deploy

O projeto está configurado para deploy na **Vercel** com banco **Neon** (PostgreSQL serverless).

1. Push para `main` dispara deploy automático
2. Variáveis de ambiente configuradas na Vercel
3. Build usa `next build` com output standalone

---

## Arquivos Importantes

| Arquivo | Descrição |
|---------|-----------|
| `src/lib/prisma.ts` | Cliente Prisma singleton |
| `src/lib/auth.ts` | Configuração NextAuth |
| `src/lib/parceiro.ts` | Dados do parceiro Vakinha |
| `prisma/schema.prisma` | Schema do banco |
| `next.config.mjs` | Configuração Next.js |
| `tailwind.config.ts` | Configuração Tailwind |
