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
`site-jogos/` deste repositório). Por enquanto só tem o jogo dos órgãos.

- `orgaos.html` — o jogo dos órgãos. **Arquivo gerado** por `npm run site:jogos` (`scripts/gerar-site-jogos.ts`):
  rodar de novo e fazer commit sempre que mexer em `src/lib/jogos/orgaos`. Não editar à mão.
- `icon.svg` — cópia de `public/icon.svg` (o script também copia)
- `capa-orgaos.jpg` — a imagem que aparece quando mandam o link (1200 x 630: a abertura do jogo sem os botões do canto)
- `vercel.json` — endereços sem `.html` (`/orgaos`); a raiz leva para `/orgaos`

Para pôr no ar (uma vez, no painel da Vercel): Add New → Project → importar `portal-omocodoteamo` → Root Directory
`site-jogos` (Framework Preset: Other, sem build) → Deploy. Depois, em Settings → Domains, adicionar
`jogos.omocodoteamo.com.br` (se o DNS do domínio não estiver na Vercel, criar o CNAME `jogos` com o valor que a Vercel
mostrar). Daí em diante, cada push na `main` atualiza o site sozinho.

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
