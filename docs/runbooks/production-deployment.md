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

## Sequência

1. Restaurar um backup em ambiente de homologação e executar `npm run db:deploy`.
2. Rodar `npm run check`, `npm run build` e o smoke autenticado em navegador.
3. Conferir contagens e amostras do importador com a fiscalização.
4. Confirmar o Vercel Blob privado e testar upload/download autenticado.
5. Publicar com health check em `/api/health`, logs e rotina de backup.
6. Somente então resolver decisões, ativar obrigações e gerar competências.

Estado em 15/07/2026: projeto Vercel e Blob privado `gru1` criados. O banco Neon `gru1`
aguarda o aceite dos termos do Marketplace pelo titular da conta antes do provisionamento.
