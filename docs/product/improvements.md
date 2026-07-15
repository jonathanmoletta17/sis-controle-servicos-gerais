# Melhorias recomendadas

O fluxo principal já está operacional. Os itens abaixo são evolução de produto ou governança;
não são defeitos ocultos do deploy atual.

## Antes de inserir dados reais

1. Aprovar número, vigência, destinos e responsáveis do contrato; hoje a fonte é mantida como
   `A-CONFIRMAR-XLSX-2026` para não inventar informação.
2. Substituir a conta administrativa inicial por identidades institucionais, definir matriz de
   perfis e, preferencialmente, integrar SSO corporativo.
3. Aprovar política de retenção e descarte de CPF, documentos, fotos e comprovantes.
4. Executar um ensaio documentado de backup e restauração do Neon e definir responsáveis por
   incidente, domínio e monitoramento.
5. Revisar com a fiscalização as 26 obrigações ambíguas antes de ativar cronogramas.

## Próxima onda funcional

1. Alertas de vencimento de documentos e painel de pendências por terceirizado, empresa e função.
2. Termo de recebimento com assinatura/QR Code e trilha de confirmação pelo próprio recebedor.
3. Relatórios e exportações por período, pessoa, material, empresa e situação de conformidade.
4. Administração de usuários e consulta de auditoria pela interface, com segregação de funções.
5. Busca, filtros e paginação server-side para o crescimento do catálogo e do histórico.
6. Fluxo controlado para revisar e complementar as 33 fotos ausentes, preservando autoria e
   proveniência da imagem adicionada.

## Evolução posterior

1. Notificações institucionais por e-mail/Teams para vencimentos e recebimentos pendentes.
2. PWA ou modo de captura móvel assistida para equipes em campo, sem persistir evidências em
   armazenamento público do dispositivo.
3. Leitura de QR Code/código de barras e integração com estoque, somente após a definição formal
   de almoxarifados, saldos e responsabilidades.
4. Indicadores de consumo e previsão, sempre derivados de fatos auditáveis e nunca usados para
   preencher lacunas da planilha por inferência.
