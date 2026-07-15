# SIS Serviços Gerais

Sistema institucional para controlar obrigações contratuais, competências, recebimentos, inspeção, estoque, uniformes/EPI e conformidade documental de Serviços Gerais da Casa Civil do Rio Grande do Sul.

## Princípio do domínio

O sistema não pergunta apenas se um item “já foi entregue”. Ele registra:

`obrigação vigente + competência + destino + devido + entregue + aceito + rejeitado + dispensado + pendente`

O XLSX legado é importado com proveniência e anomalias. Valores como `Não`, `ok`, `Ainda temos`, parcialidades e datas textuais permanecem evidência; não são convertidos silenciosamente em fatos contratuais.

## Stack

- Next.js 16, React 19 e TypeScript;
- PostgreSQL e Prisma 6 com migrations;
- Auth.js/NextAuth por credenciais e RBAC;
- modelo de evidências privadas preparado para um storage institucional (a integração do provedor é um gate de implantação);
- Vitest e smoke de navegador real via Playwright CLI;
- Docker Compose para desenvolvimento.

## Início rápido

```bash
cp .env.example .env
docker compose up -d
npm install
npm run db:deploy
npm run db:seed
npm run dev
```

Abra `http://localhost:3000`. As credenciais locais vêm de `ADMIN_EMAIL` e `ADMIN_PASSWORD`.

## Importação do XLSX

O arquivo original não é versionado. Copie-o para:

```text
data/raw/CHECKLISTS-CAROLDO-servicosGerais.xlsx
```

Valide sem persistir:

```bash
npm run import:validate
```

Importe catálogo, obrigações em revisão, perfis e requisitos:

```bash
npm run import:xlsx
```

O hash esperado está em `.env.example`. Uma divergência bloqueia a importação até revisão explícita.

## Gates

```bash
npm run check
npm run build
```

O smoke em navegador real é executado com Playwright CLI conforme o runbook de validação.

## Documentação

- `docs/architecture/overview.md` — contextos e fluxo;
- `docs/domain/open-decisions.md` — decisões que a planilha não permite inferir;
- `docs/runbooks/local-development.md` — ambiente local;
- `docs/runbooks/backup-restore.md` — recuperação;
- `docs/runbooks/production-deployment.md` — gates para implantação institucional;
- `docs/validation/2026-07-15.md` — evidências do primeiro ciclo ponta a ponta;
- `docs/adr/0001-modular-monolith.md` — decisão arquitetural.
