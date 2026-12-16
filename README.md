# AeroMile Intelligence

Plataforma SaaS de inteligência de viagens, milhas e otimização financeira. Transforma saldos, cartões, transferências e passagens em decisões objetivas: **qual decisão tomar, quanto economiza ou custa, e por que é melhor que as alternativas**.

## Como rodar

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # motor de cálculos, scores e engine (Vitest)
npm run build        # build de produção em dist/
npm run build:single # um único index.html (demo/hospedagem estática simples)
```

## Módulos

| Rota | Módulo |
|---|---|
| `/` | Visão Geral: KPIs, Next Best Action, saúde da carteira, oportunidades, projeção |
| `/carteira` | Saldos (CRUD), Motor de CPM, Carrinho de emissão, Histórico |
| `/transferencias` | Grafo interativo, calculadora bonificada (0/30/50/80/100%), campanhas |
| `/voos` | Flight Purchase Intelligence Score, painel de preços, conexões, aderência ao saldo |
| `/destinos` | Catálogo LATAM, filtros, Travel Value Score, mapa |
| `/cartoes` | Comparador, simulador de upgrade (break-even), perfil financeiro |
| `/estrategias` | AeroMile Intelligence Engine, cronograma reverso, compras bonificadas, clubes |
| `/alertas` | Alertas configuráveis + notificações internas |
| `/relatorios` | Indicadores financeiros, relatório mensal, CSV e PDF |
| `/configuracoes` | Premissas, pesos, import/export, qualidade dos dados, log |

O **simulador global** (topo) altera bônus, dólar, gasto mensal e horizonte; tudo é recalculado na hora e valores simulados ficam listrados em âmbar.

## Transparência dos dados

Toda informação é classificada como **REAL**, **HISTÓRICA**, **SIMULADA**, **ESTIMADA** ou **PROJETADA**, com fonte e data.

- Saldos iniciais (30.000 Esfera + 9.000 Livelo): REAL, informados pela usuária.
- Paridades Esfera/Livelo: REAL de fonte secundária pública (Cartões e Viagens, ref. set/2026). Confirmar no site oficial.
- Rotas C6/Itaú/Inter: **não confirmadas**, ficam fora dos cálculos.
- Cartões, clubes, milhas e preços de destinos: ESTIMADA (referências, não cotações).
- Histórico de preços e itinerários: **série sintética** determinística, rotulada SIMULADA.
- Campanhas ativas: o app **não inventa bônus**. Só vale o que a usuária cadastrar.

## Arquitetura

```
src/
  app/            router, providers (TanStack Query)
  components/     ui (padrão shadcn), layout, dashboard, charts, cards, forms, maps
  modules/        overview, wallet, transfers, flights, destinations, credit-cards,
                  strategies, alerts, reports, settings
  data/           loyaltyPrograms, cardsStrategy, destinations, flightsAndLatam, simulatedCampaigns
  engine/         intelligence.ts (Next Best Action), valuation.ts
  services/       flights, loyalty, cards, alerts, dataQuality (contratos para provedores externos)
  store/          Zustand + persistência local versionada, esquemas Zod de import/export
  utils/          calculations.ts (fórmulas), scoring.ts, currency.ts, dates.ts
supabase/migrations/  schema PostgreSQL com RLS por usuário
prisma/schema.prisma  modelo equivalente para backend Node.js
```

Regras: fórmulas só em `utils/calculations.ts` e `utils/scoring.ts` (nenhuma fórmula em componentes); dados em `data/`; integrações atrás de interfaces em `services/` (ex.: `setFlightsProvider` para plugar uma API de tarifas autorizada).

## Backend (preparado)

1. Crie um projeto Supabase e aplique `supabase/migrations/20261216000000_init.sql`.
2. Ative Auth (e-mail/OAuth). RLS garante que cada usuário só lê/escreve os próprios dados.
3. Substitua o `storage` do Zustand por um adaptador que sincroniza com as tabelas (`profiles`, `loyalty_balances`, `ledger_entries`, `alerts`…).
4. `transfer_routes` e `price_observations` recebem dados de referência via service role (feeds autorizados).

Nunca armazene credenciais bancárias ou senhas de programas de fidelidade.
