# Visão arquitetural

## Contextos

1. **Identidade:** usuários, perfis, sessão e autorização.
2. **Contratos:** empresa, contrato, vigência e destinos.
3. **Catálogo:** produto, classe, unidade, embalagem e variantes.
4. **Planejamento:** obrigação versionada e competência imutável.
5. **Recebimento:** cabeçalho, linhas, aceite, rejeição, anexos e assinatura.
6. **Estoque:** livro de movimentos; saldo sempre derivado.
7. **Entrega individual:** qualquer material distribuído a uma pessoa, com confirmação e comprovante opcional.
8. **Conformidade:** requisitos por função e documentos com validade.
9. **Importação:** proveniência, anomalias e decisões abertas.
10. **Relatórios:** projeções somente a partir de fatos auditáveis.

## Invariantes

- Receber não significa aceitar.
- Aceitar no almoxarifado não significa alocar a uma pessoa.
- Não há alteração direta de saldo.
- Mudança de regra não recalcula o passado.
- Dispensa por estoque exige saldo, motivo, autor e data.
- Ambiguidade da fonte não é resolvida automaticamente.
- Arquivo privado não possui URL pública permanente.

## Risco residual de dependências

Em 15/07/2026, `npm audit` reporta cinco avisos moderados em dependências transitivas de
Next/PostCSS, NextAuth/UUID e ExcelJS/UUID. Não há aviso alto ou crítico. O npm oferece apenas
downgrades incompatíveis via `--force`; por isso a atualização deve aguardar versões compatíveis
dos pacotes diretos e ser reavaliada em cada ciclo de manutenção.
