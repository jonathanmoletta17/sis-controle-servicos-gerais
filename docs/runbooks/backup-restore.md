# Backup e restauração

## RPO/RTO

Devem ser aprovados antes de produção. Neon Free não substitui backup operacional.

## Procedimento mínimo

1. gerar `pg_dump` em formato custom;
2. criptografar antes de copiar para destino externo;
3. registrar hash, horário, banco e migration aplicada;
4. restaurar periodicamente em banco vazio;
5. executar smoke test de catálogo, obrigações, recebimentos e auditoria;
6. registrar duração e resultado.

Nunca declare um backup válido sem teste de restauração.
