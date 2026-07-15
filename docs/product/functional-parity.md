# Consolidação funcional com o sistema anterior

Estudo realizado em 15/07/2026 sobre o sistema anterior `sis-controle-entregas-caroldo` e o sistema atual. O objetivo foi recuperar comportamentos úteis sem copiar limitações de segurança ou comprometer a proveniência do XLSX.

| Área | Sistema anterior | Sistema consolidado | Decisão |
| --- | --- | --- | --- |
| Terceirizados | cadastro, busca, edição, troca de função, inativação e relatório | cadastro com erro amigável, busca por nome/final do CPF, filtros de status, edição, desligamento/reativação auditáveis e relatório imprimível | paridade ampliada |
| CPF | armazenado em texto simples | validação oficial, hash para unicidade, cifra e exibição somente dos quatro últimos dígitos | segurança superior preservada |
| Materiais | linhas e cards abriam detalhe com imagem | todos os cards, checklists, matrizes e históricos abrem modal acessível com imagem, especificação, embalagem e fonte | paridade ampliada |
| Entregas | criação, exclusão e comprovante | criação, confirmação, comprovante privado, filtros e cancelamento lógico com motivo | exclusão física substituída por trilha auditável |
| Checklists | esperado versus entregue por pessoa e função | progresso combinado de materiais e documentos, checklist individual e matriz material × terceirizado | paridade ampliada |
| Usuários | cadastro, perfil, status, reset e troca de senha | administração por perfil ADMIN, senha temporária de exibição única e troca da própria senha | paridade com controles adicionais |
| Auditoria | consulta de eventos | consulta por autor, entidade, ação e período, com antes/depois e motivo | paridade ampliada |
| Relatórios | ficha imprimível do terceirizado | relatório protegido com cadastro, checklist, documentos e entregas válidas | paridade recuperada |

## Divergências intencionais

- O catálogo importado não recebe edição ou exclusão livre pela interface. Nome, especificação, imagem e vínculo com função mantêm a proveniência da planilha; correções devem passar por uma nova importação controlada.
- Entregas não são apagadas. O cancelamento preserva fato, autor, data e justificativa e retira o registro dos indicadores operacionais.
- Arquivos e comprovantes permanecem privados e só são baixados por rota autenticada.
- Mudança de função preserva documentos e entregas anteriores e cria os requisitos ausentes da nova função, sem reescrever o passado.

## Fluxo operacional consolidado

1. Administrador cria usuários institucionais e define o menor perfil necessário.
2. Fiscalização cadastra o terceirizado, empresa, contrato, função e admissão.
3. O prontuário gera automaticamente os requisitos documentais e materiais da função.
4. Evidências são anexadas e revisadas; materiais são entregues com confirmação e comprovante opcional.
5. Checklists, pendências e relatório refletem apenas entregas não canceladas.
6. Alterações, desligamentos, reativações, confirmações e cancelamentos permanecem na auditoria.

