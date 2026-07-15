# Implantação de produção

## Pré-condições institucionais

- titularidade definida para aplicação, PostgreSQL e storage privado;
- referência, vigência, destinos e responsáveis do contrato aprovados;
- política de retenção de documentos pessoais aprovada;
- identidade institucional ou usuários iniciais definidos;
- domínio, DNS e responsáveis por incidentes definidos.

## Variáveis obrigatórias

`DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `PII_ENCRYPTION_KEY`,
credenciais iniciais e `BLOB_READ_WRITE_TOKEN`. Segredos locais e a planilha original não podem ser publicados.

## Acesso Vercel e Neon para manutenção

O banco é um recurso Neon gerenciado pelo Marketplace da Vercel. Para a operação atual não é
necessário fornecer senha do Neon, API key do Neon nem qualquer segredo em conversa. O acesso
necessário é:

1. sessão ativa da Vercel CLI na conta/equipe proprietária (`npx vercel login` se expirar);
2. permissão de manutenção no projeto `sis-controle-servicos-gerais`;
3. permissão para gerenciar integrações Marketplace, variáveis e deployments;
4. projeto local ligado pela pasta `.vercel` — arquivo local, não versionado;
5. variáveis obtidas diretamente da Vercel, nunca copiadas para issue, commit ou chat.

O Neon herda a autorização do recurso integrado. Uma API key própria só será necessária se no
futuro houver automação fora da Vercel, como administração direta pela API/CLI do Neon.

## Sequência

1. Restaurar um backup em ambiente de homologação e executar `npm run db:deploy`.
2. Rodar `npm run check`, `npm run build` e o smoke autenticado em navegador.
3. Conferir contagens e amostras do importador com a fiscalização.
4. Confirmar o Vercel Blob privado e testar upload/download autenticado.
5. Publicar com health check em `/api/health`, logs e rotina de backup.
6. Somente então resolver decisões, ativar obrigações e gerar competências.

Estado em 15/07/2026: Vercel, Blob privado e Neon estão provisionados; três migrations, seed,
importação, deploy e smoke autenticado foram concluídos. A terceira migration adiciona o
cancelamento auditável de entregas (`voidedAt` e `voidReason`). URL canônica:
`https://sis-controle-servicos-gerais.vercel.app`.
