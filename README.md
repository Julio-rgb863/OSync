# OSync ERP

Plataforma de gestão empresarial desktop-first construída com Next.js, TypeScript e Prisma. Integra operações, finanças, estoque multi-depósito, CRM, aprovações e inteligência analítica em uma única base de dados.

---

## Módulos

| Módulo | Capacidades principais |
|---|---|
| **Dashboard & BI** | Indicadores financeiros e operacionais em tempo real, diagnósticos automáticos e feed de auditoria. |
| **Ordens de Serviço** | Ciclo completo de OS, laudo técnico, comentários, geração de PDF com assinatura e sincronização bidirecional com monday.com. |
| **Financeiro** | Contas a pagar e receber, DRE, liquidação em um clique e cálculo de saldo realizado vs. projetado. |
| **Estoque & Lotes** | Múltiplos depósitos, rastreabilidade por lote e validade, transferências entre unidades e Curva ABC. |
| **CRM & Vendas** | Funil Kanban em cinco estágios, valor ponderado de pipeline, taxa de conversão e timeline do cliente. |
| **Motor de Aprovações** | Workflow multi-etapas por alçada para compras, pagamentos, férias e contratos com score de risco por IA. |
| **Fornecedores** | Cadastro homologado com avaliação de SLA, lead time e condições comerciais. |
| **Command Center & IA** | Paleta de comandos (`Ctrl+K`) e AI Copilot (`Ctrl+J`) com consultas em linguagem natural direto no banco. |
| **Governança (RBAC)** | Perfis `ADMIN`, `TECNICO` e `ATENDENTE` com permissões por módulo e trilha de auditoria (`AuditLog`). |

---

## Stack

- **Aplicação:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Estilização:** Tailwind CSS v4, Radix UI, Framer Motion, Recharts
- **Dados & Auth:** Prisma ORM, SQLite, NextAuth v5 (JWT), Zod
- **Integrações & Infra:** monday.com GraphQL API, Docker

---

## Início rápido

```bash
git clone https://github.com/Julio-rgb863/OSync.git
cd OSync
npm install --legacy-peer-deps
cp .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

Acesse `http://localhost:3000`.

### Comandos do banco

- `npm run db:push` — sincroniza o schema Prisma com o banco local
- `npm run db:seed` — popula dados iniciais de demonstração
- `npm run db:studio` — abre o Prisma Studio no navegador
- `npm run db:reset` — recria o banco e executa o seed

---

## Acesso de demonstração

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@osync.com` | `admin123` |
| Técnico | `tecnico@osync.com` | `tech123` |
| Atendente | `atendente@osync.com` | `atend123` |

---

## Documentação

- Modelagem de dados e diagrama ERD: [docs/DATABASE.md](docs/DATABASE.md)

---

## Licença

[MIT](LICENSE)
