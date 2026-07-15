import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const decisions = [
  [
    "contract-reference",
    "Qual contrato e vigência governam cada uma das 14 abas?",
  ],
  [
    "quantity-scope",
    "Quantidade mensal é por contrato, destino, equipe, função ou colaborador?",
  ],
  [
    "monthly-quarterly",
    "Em quantidade mensal com reposição trimestral, qual é a quantidade por ciclo?",
  ],
  [
    "proportionality",
    "Qual fórmula determina proporcionalidade no primeiro e último mês?",
  ],
  ["stock-waiver", "Saldo em estoque pode dispensar obrigação contratual?"],
  ["stock-threshold", "Qual saldo mínimo permite postergar e quem autoriza?"],
  [
    "negative-status",
    "Como distinguir não devido, não solicitado, não entregue e rejeitado?",
  ],
  ["locations", "Quais locais e almoxarifados existem?"],
  [
    "formal-signatures",
    "Quais assinaturas possuem valor formal e em qual granularidade?",
  ],
  [
    "wave-one-scope",
    "Uniformes/EPI e documentos entram na primeira onda operacional?",
  ],
  [
    "file-retention",
    "Qual retenção se aplica a fotos, termos e documentos pessoais?",
  ],
] as const;

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@servicos-gerais.local";
  const password =
    process.env.ADMIN_PASSWORD ?? "troque-esta-senha-antes-de-usar";
  await db.user.upsert({
    where: { email },
    update: { active: true, role: "ADMIN" },
    create: {
      name: "Administrador local",
      email,
      passwordHash: await hash(password, 12),
      role: "ADMIN",
    },
  });

  for (const [key, question] of decisions) {
    await db.domainDecision.upsert({
      where: { key },
      update: { question },
      create: { key, question, owner: "Fiscalização / gestão contratual" },
    });
  }
}

main()
  .then(() =>
    console.log(
      `Seed concluído: usuário ${process.env.ADMIN_EMAIL ?? "admin@servicos-gerais.local"} e decisões abertas.`,
    ),
  )
  .finally(() => db.$disconnect());
