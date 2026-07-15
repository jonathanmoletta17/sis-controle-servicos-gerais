# SIS Serviços Gerais

Sistema institucional para controlar os materiais de Serviços Gerais, o cadastro de terceirizados, os checklists por função e cada entrega individual na Casa Civil do Rio Grande do Sul.

## Fluxo principal

`materiais da planilha → terceirizado e função → checklist → entrega → confirmação de recebimento`

O XLSX é importado com proveniência. A base atual possui 188 materiais; 155 têm foto vinculada na própria fonte e 33 aparecem com a indicação explícita “sem foto na planilha”. A auditoria classifica 109 mídias do arquivo: 1 logotipo, 98 imagens únicas vinculadas aos materiais (reutilizadas em diferentes funções) e 10 imagens adicionais duplicadas sem âncora de linha válida. Nenhum terceirizado é inventado: a fonte contém formulários em branco e o cadastro real é feito pela fiscalização.

## Stack

- Next.js 16, React 19 e TypeScript;
- PostgreSQL e Prisma 6 com migrations;
- Auth.js/NextAuth por credenciais e RBAC;
- Vercel Blob privado em produção e armazenamento local privado em desenvolvimento;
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

Importe catálogo, imagens embutidas, perfis e requisitos:

```bash
npm run import:xlsx
```

O hash esperado está em `.env.example`. Uma divergência bloqueia a importação até revisão explícita.

Na importação persistente, as imagens vinculadas são extraídas para `public/catalog/items` e associadas ao respectivo material.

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
- `docs/product/improvements.md` — próximos passos de governança e evolução funcional;
- `docs/product/functional-parity.md` — comparação com o sistema anterior e decisões da consolidação;
- `docs/adr/0001-modular-monolith.md` — decisão arquitetural.
