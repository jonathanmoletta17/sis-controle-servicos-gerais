# Implantação de produção

## Pré-condições institucionais

- titularidade definida para aplicação, PostgreSQL e storage privado;
- referência, vigência, destinos e responsáveis do contrato aprovados;
- política de retenção de documentos pessoais aprovada;
- identidade institucional ou usuários iniciais definidos;
- domínio, DNS e responsáveis por incidentes definidos.

## Variáveis obrigatórias

`DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, credenciais iniciais e
configuração do storage privado. Segredos locais e a planilha original não podem ser publicados.

## Sequência

1. Restaurar um backup em ambiente de homologação e executar `npm run db:deploy`.
2. Rodar `npm run check`, `npm run build` e o smoke autenticado em navegador.
3. Conferir contagens e amostras do importador com a fiscalização.
4. Integrar e testar storage privado antes de habilitar anexos/documentos pessoais.
5. Publicar com health check em `/api/health`, logs e rotina de backup.
6. Somente então resolver decisões, ativar obrigações e gerar competências.

Não usar conta pessoal gratuita para dados institucionais sem autorização formal.
