"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/shared/infrastructure/db";
import { requireRole } from "@/shared/auth/dal";
import {
  competenceState,
  occursInMonth,
} from "@/modules/competence/domain/schedule";

export async function generateCompetences(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const input = z
    .object({
      year: z.coerce.number().int().min(2020).max(2100),
      month: z.coerce.number().int().min(1).max(12),
    })
    .parse({ year: formData.get("year"), month: formData.get("month") });
  const obligations = await db.obligation.findMany({
    where: { state: "ACTIVE", needsReview: false },
  });
  let generated = 0;
  await db.$transaction(async (tx) => {
    for (const rule of obligations) {
      if (!occursInMonth(rule.recurrence, input.month, rule.intervalMonths))
        continue;
      const dueAt = new Date(
        Date.UTC(
          input.year,
          input.month - 1,
          Math.min(rule.dueDay ?? 10, 28),
          23,
          59,
          59,
        ),
      );
      await tx.competence.upsert({
        where: {
          obligationId_referenceYear_referenceMonth: {
            obligationId: rule.id,
            referenceYear: input.year,
            referenceMonth: input.month,
          },
        },
        update: {},
        create: {
          obligationId: rule.id,
          referenceYear: input.year,
          referenceMonth: input.month,
          dueAt,
          quantityDue: rule.baseQuantity,
          state: competenceState(dueAt),
          ruleSnapshot: {
            recurrence: rule.recurrence,
            intervalMonths: rule.intervalMonths,
            baseQuantity: rule.baseQuantity.toString(),
            unitCode: rule.unitCode,
            sourceSheet: rule.sourceSheet,
            sourceRow: rule.sourceRow,
          },
        },
      });
      generated += 1;
    }
    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "GENERATE",
        entityType: "Competence",
        reason: `${input.month}/${input.year}`,
        after: { generated, activeRules: obligations.length },
      },
    });
  });
  revalidatePath("/competencias");
  revalidatePath("/");
}
