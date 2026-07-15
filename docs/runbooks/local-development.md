# Desenvolvimento local

1. Copie `.env.example` para `.env` e troque segredos.
2. Suba PostgreSQL com `docker compose up -d`.
3. Aguarde `docker compose ps` mostrar o banco saudável.
4. Execute `npm run db:deploy && npm run db:seed`.
5. Copie o XLSX para `data/raw` e rode `npm run import:validate`.
6. Execute `npm run dev`.

O banco usa a porta 5434 para não colidir com o sistema de ferramentas na 5433.
