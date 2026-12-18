# 📈 CodeStreet — The Feature Futures Exchange

![React 19](https://img.shields.io/badge/frontend-React%2019-blue.svg)
![Node.js](https://img.shields.io/badge/backend-Node.js-green.svg)
![Tailwind CSS v4](https://img.shields.io/badge/UI-Tailwind%20v4-blueviolet.svg)
![PWA](https://img.shields.io/badge/mobile-PWA%20Ready-orange.svg)

**CodeStreet** é uma plataforma de roadmap financiada coletivamente: solicitações de features viram ativos negociáveis em uma simulação de mercado. Times de produto podem transformar o backlog em um exchange simulado com IPOs, ETFs, opções, dividendos e ferramentas de IA.

---

## ✨ O que existe no produto

- **Exchange (`/`)**: lista de features com preço, variação, sparkline, votos, compra, boost e filing de IPO.
- **Portfolio (`/portfolio`)**: posições long/short, contratos de opções, P&L e saque de dividendo diário simulado.
- **Feature (`/feature/:id`)**: gráfico de preços, histórico, comentários, compra/short, opções e status administrativo.
- **ETFs e Market Indexes**: índices derivados dos arquivos `src/assets/*.ets`.
- **Ferramentas de mercado**: Sniper Mode (PRO), Quantum Trade, Insider Intel, Foundry, AI Agency, Shark Pitch, ICO e Crash Game.
- **Admin (`/admin/wealth`)**: painel de receita, AUM, workspace e simulações de mercado.
- **PWA**: build via `vite-plugin-pwa` com service worker e manifesto instalável.

---

## 🛠️ Stack

| Camada | Tecnologia |
| :--- | :--- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS v4, Recharts |
| Backend | Node.js, Express 5, SQLite (`sqlite3`) |
| Integrações | `@google/genai` (Gemini, opcional) e `stripe` (checkout simulado) |
| Testes | Jest + Testing Library + supertest; Playwright em `verify_visuals.py` |
| PWA | `vite-plugin-pwa` (`generateSW`) |

---

## 🚀 Guia de início rápido

### Pré-requisitos

- **Node.js 22+**
- **pnpm 10+** (o `Dockerfile` usa `pnpm@10.34.9`; `package-lock.json` e `pnpm-lock.yaml` estão versionados)

### Instalação

```bash
git clone https://github.com/juninmd/code-street.git
cd code-street
pnpm install
```

### Desenvolvimento

Em dois terminais:

```bash
# Terminal 1 — API + SQLite na porta 3000
ADMIN_TOKEN="$(openssl rand -hex 32)" pnpm run server

# Terminal 2 — Vite na porta 5173, com proxy /api -> http://localhost:3000
pnpm run dev
```

Acesse `http://localhost:5173`.

Variáveis de ambiente:

| Variável | Obrigatória? | Uso |
| :--- | :--- | :--- |
| `ADMIN_TOKEN` | Para rotas admin | Sem ela, as rotas admin respondem `503` (fail closed). O painel pede o token na primeira chamada `401` e o guarda apenas em `sessionStorage`. |
| `GEMINI_API_KEY` | Não | Habilita geração de texto/JSON no Gemini. Sem a chave, as rotas usam fallbacks locais. |
| `PORT` | Não | Porta do Express (padrão `3000`). |

As rotas protegidas são: `/api/admin/*`, `POST /api/market/crash`, `POST /api/market/dividends` e `PATCH /api/features/:id/status`. Envie `Authorization: Bearer <ADMIN_TOKEN>`.

### Build e produção

```bash
pnpm run build     # gera dist/ e o service worker
pnpm run preview   # serve o build Vite localmente
pnpm run server    # Express serve dist/ + API na porta 3000
```

### Testes e verificação

```bash
pnpm test          # Jest (frontend + server/tests)
pnpm run build     # valida o bundle de produção
```

`verify_visuals.py` é um smoke visual opcional com Playwright (Python): precisa do servidor e do Vite rodando nas portas `3000`/`5173` e grava `verification_*.png` (ignorado pelo git).

### Docker

```bash
docker build -t code-street .
docker run --rm -p 3000:3000 -e ADMIN_TOKEN="$(openssl rand -hex 32)" code-street
```

O `Dockerfile` usa multi-stage: instala dependências de produção em um estágio separado e copia `dist/` + `server/` para a imagem final sem `pnpm`.

---

## 📂 Arquitetura

```text
code-street/
├── src/
│   ├── components/     # UI de mercado, alerts, modais e dashboards
│   ├── hooks/          # usePolling (pausa com aba oculta)
│   ├── pages/          # Board, Portfolio, FeatureDetail, AdminWealth, etc.
│   ├── utils/          # portfolio, adminFetch, haptics, leveling
│   ├── assets/         # Definições .ets dos ETFs
│   ├── App.jsx         # Rotas com lazy loading das telas
│   ├── Layout.jsx      # Shell, navegação desktop/mobile e PWA install
│   └── index.css       # Tokens de design Tailwind v4
├── server/
│   ├── index.js        # Rotas REST, estáticos e fallback do SPA
│   ├── db.js           # Schema e seed do SQLite
│   ├── dbAccess.js     # Fila serializada + transações atômicas
│   ├── adminAuth.js    # Bearer token com timingSafeEqual
│   ├── gemini.js       # Integração Gemini com fallbacks
│   └── tests/          # Testes de API e regras
├── public/             # Manifest e ícones
├── docs/evidence/      # Evidências visuais de PRs
├── .github/workflows/  # Validate, Deploy, Security e Release Drafter
├── Dockerfile
├── vite.config.js
└── package.json
```

O backend usa uma única conexão SQLite com uma fila em `server/dbAccess.js`: statements são serializados e operações de escrita compostas usam `withTransaction` (`BEGIN`/`COMMIT`/`ROLLBACK`). Valores monetários seguem a regra de centavos/precisão no servidor; a taxa de underwriting de 5% é aplicada nas simulações de mercado.

---

## 🔒 Segurança

- Rotas administrativas exigem `ADMIN_TOKEN` e falham fechadas quando a variável não existe.
- Entradas numéricas são validadas antes de gravar no SQLite; queries usam parâmetros.
- Tokens de admin ficam apenas em `sessionStorage` no navegador.
- Rotas `/api/*` desconhecidas retornam `404` em JSON (não caem no HTML do SPA).

---

## 📄 Licença

Distribuído sob a licença MIT.
