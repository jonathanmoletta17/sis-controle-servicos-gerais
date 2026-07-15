"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/shared/infrastructure/db";
import { requireRole } from "@/shared/auth/dal";

const decisionSchema = z.object({
  key: z.string().min(1),
  decision: z.string().trim().min(4).max(2000),
  rationale: z.string().trim().max(3000).optional(),
});

export async function decideDomain(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  const input = decisionSchema.parse({
    key: formData.get("key"),
    decision: formData.get("decision"),
    rationale: formData.get("rationale") || undefined,
  });
  const before = await db.domainDecision.findUniqueOrThrow({
    where: { key: input.key },
  });
  await db.$transaction(async (tx) => {
    await tx.domainDecision.update({
      where: { key: input.key },
      data: {
        state: "DECIDED",
        decision: input.decision,
        rationale: input.rationale,
        decidedAt: new Date(),
        closedById: session.user.id,
      },
    });
    if (input.key === "contract-reference") {
      const reference = input.decision.match(/\b\d{3}\/20\d{2}\b/)?.[0];
      if (reference)
        await tx.contract.updateMany({
          where: { number: "A-CONFIRMAR-XLSX-2026" },
          data: {
            number: reference,
            sourceNotes: `Referência confirmada por ${session.user.email}. Decisão: ${input.decision}`,
          },
        });
    }
    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "DECIDE",
        entityType: "DomainDecision",
        entityId: before.id,
        reason: input.rationale,
        before: JSON.parse(JSON.stringify(before)),
        after: input,
      },
    });
  });
  revalidatePath("/configuracoes/decisoes");
  revalidatePath("/");
}

export async function activateReviewedObligations() {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  const contractDecision = await db.domainDecision.findUnique({
    where: { key: "contract-reference" },
  });
  if (contractDecision?.state !== "DECIDED")
    throw new Error("Confirme primeiro a referência contratual.");
  const result = await db.$transaction(async (tx) => {
    const updated = await tx.obligation.updateMany({
      where: { state: "DRAFT", needsReview: false },
      data: { state: "ACTIVE" },
    });
    await tx.contract.updateMany({
      where: { status: "DRAFT" },
      data: { status: "ACTIVE" },
    });
    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "ACTIVATE_BATCH",
        entityType: "Obligation",
        reason: "Ativação das regras sem alerta após decisão contratual.",
        after: { count: updated.count },
      },
    });
    return updated.count;
  });
  revalidatePath("/obrigacoes");
  revalidatePath("/");
  void result;
}

export async function approveObligation(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  const input = z
    .object({
      id: z.string().cuid(),
      reason: z.string().trim().min(8).max(1000),
    })
    .parse({ id: formData.get("id"), reason: formData.get("reason") });
  const contractDecision = await db.domainDecision.findUnique({
    where: { key: "contract-reference" },
  });
  if (contractDecision?.state !== "DECIDED")
    throw new Error("Confirme primeiro a referência contratual.");
  const before = await db.obligation.findUniqueOrThrow({
    where: { id: input.id },
  });
  await db.$transaction([
    db.obligation.update({
      where: { id: input.id },
      data: {
        needsReview: false,
        reviewReason: `${before.reviewReason ?? ""}\nValidado: ${input.reason}`,
        state: "ACTIVE",
      },
    }),
    db.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "APPROVE_RULE",
        entityType: "Obligation",
        entityId: input.id,
        reason: input.reason,
        before: JSON.parse(JSON.stringify(before)),
        after: { state: "ACTIVE", needsReview: false },
      },
    }),
  ]);
  revalidatePath("/obrigacoes");
  revalidatePath("/");
}
