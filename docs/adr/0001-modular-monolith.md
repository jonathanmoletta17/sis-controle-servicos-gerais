# ADR 0001 — monólito modular em repositório novo

**Status:** aceito em 15/07/2026.

## Decisão

Criar um repositório novo com Next.js e módulos de domínio isolados, reutilizando conceitos de infraestrutura do sistema de ferramentas, sem copiar regras, seed, uploads ou telas de negócio.

## Motivos

- o domínio recorrente tem chave temporal e quantitativa diferente;
- Auth, auditoria, PostgreSQL, storage e identidade visual são reutilizáveis;
- microserviços aumentariam custo operacional sem necessidade comprovada;
- repositório independente preserva histórico, deploy e rollback dos dois produtos.

## Consequências

- migrations desde o primeiro commit;
- imports explícitos entre módulos;
- extração futura só diante de carga ou propriedade operacional comprovada;
- decisões contratuais ficam registradas, não escondidas no código.
