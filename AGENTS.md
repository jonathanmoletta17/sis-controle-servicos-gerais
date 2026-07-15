<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Projeto SIS Serviços Gerais

- O XLSX é fonte legada, nunca regra executável implícita. Preserve arquivo, aba, linha, valor bruto, hash e confiança em toda importação.
- Não invente interpretação para periodicidade, proporcionalidade, saldo ou vigência. Registre a dúvida em `DomainDecision` e mantenha a obrigação em revisão.
- Recebimento contratual, movimento de estoque e alocação individual são fatos diferentes.
- Quantidade entregue, aceita, rejeitada, dispensada e pendente nunca devem ser colapsadas em um único status.
- Todo acesso a dados passa pela DAL e repete autorização perto da fonte. Proxy é apenas checagem otimista.
- Documentos e fotos operacionais são privados. Imagens públicas são permitidas somente para catálogo explicitamente público.
- Produção usa PostgreSQL e migrations versionadas. Não use `db push` em ambiente compartilhado.
- O gate obrigatório é `npm run check`; build e E2E são validações adicionais.
- UI institucional: tema escuro, acento esmeralda para Conservação, contraste AA, densidade operacional e efeitos visuais discretos.
