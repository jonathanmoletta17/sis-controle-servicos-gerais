"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/shared/infrastructure/db";
import { requireRole } from "@/shared/auth/dal";
import { splitAcceptance } from "@/modules/receipt/domain/acceptance";

export async function createReceipt(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const input = z
    .object({
      competenceId: z.string().cuid(),
      quantity: z.coerce.number().positive().max(1000000),
      documentNumber: z.string().trim().max(120).optional(),
      notes: z.string().trim().max(2000).optional(),
    })
    .parse({
      competenceId: formData.get("competenceId"),
      quantity: formData.get("quantity"),
      documentNumber: formData.get("documentNumber") || undefined,
      notes: formData.get("notes") || undefined,
    });
  const competence = await db.competence.findUniqueOrThrow({
    where: { id: input.competenceId },
    include: {
      obligation: {
        include: { contract: { include: { locations: true } }, product: true },
      },
    },
  });
  const location =
    competence.obligation.locationId ??
    competence.obligation.contract.locations[0]?.id;
  if (!location) throw new Error("Cadastre um destino antes de receber.");
  const protocol = `REC-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomUUID().slice(0, 8).toUpperCase()}`;
  await db.$transaction(async (tx) => {
    const receipt = await tx.receipt.create({
      data: {
        protocol,
        contractId: competence.obligation.contractId,
        companyId: competence.obligation.contract.companyId,
        locationId: location,
        receivedAt: new Date(),
        state: "SUBMITTED",
        documentNumber: input.documentNumber,
        notes: input.notes,
        createdById: session.user.id,
        submittedAt: new Date(),
        lines: {
          create: {
            productId: competence.obligation.productId,
            competenceId: competence.id,
            quantityDelivered: new Prisma.Decimal(input.quantity),
            unitCode: competence.obligation.unitCode,
          },
        },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "SUBMIT",
        entityType: "Receipt",
        entityId: receipt.id,
        after: {
          protocol,
          competenceId: competence.id,
          quantity: input.quantity,
        },
      },
    });
  });
  revalidatePath("/recebimentos");
}

export async function decideReceipt(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  const input = z
    .object({
      receiptId: z.string().cuid(),
      lineId: z.string().cuid(),
      accepted: z.coerce.number().min(0),
      reason: z.string().trim().max(2000).optional(),
    })
    .parse({
      receiptId: formData.get("receiptId"),
      lineId: formData.get("lineId"),
      accepted: formData.get("accepted"),
      reason: formData.get("reason") || undefined,
    });
  const receipt = await db.receipt.findUniqueOrThrow({
    where: { id: input.receiptId },
    include: { lines: true },
  });
  if (receipt.state !== "SUBMITTED")
    throw new Error("Este recebimento já foi decidido.");
  const line = receipt.lines.find((item) => item.id === input.lineId);
  if (!line) throw new Error("Linha não pertence ao recebimento.");
  const split = splitAcceptance(Number(line.quantityDelivered), input.accepted);
  if (split.rejected > 0 && !input.reason)
    throw new Error("Informe a não conformidade para a quantidade rejeitada.");
  await db.$transaction(async (tx) => {
    await tx.receiptLine.update({
      where: { id: line.id },
      data: {
        quantityAccepted: new Prisma.Decimal(split.accepted),
        quantityRejected: new Prisma.Decimal(split.rejected),
      },
    });
    if (line.competenceId) {
      const competence = await tx.competence.findUniqueOrThrow({
        where: { id: line.competenceId },
      });
      const totalAccepted =
        Number(competence.quantityAccepted) + split.accepted;
      const totalRejected =
        Number(competence.quantityRejected) + split.rejected;
      const state =
        totalAccepted >= Number(competence.quantityDue)
          ? "FULFILLED"
          : totalAccepted > 0
            ? "PARTIAL"
            : competence.state;
      await tx.competence.update({
        where: { id: competence.id },
        data: {
          quantityAccepted: new Prisma.Decimal(totalAccepted),
          quantityRejected: new Prisma.Decimal(totalRejected),
          state,
        },
      });
    }
    if (split.accepted > 0 && receipt.locationId)
      await tx.stockMovement.create({
        data: {
          productId: line.productId,
          variantId: line.variantId,
          locationId: receipt.locationId,
          receiptLineId: line.id,
          type: "RECEIPT",
          quantity: new Prisma.Decimal(split.accepted),
          unitCode: line.unitCode,
          occurredAt: new Date(),
          reason: `Aceite ${receipt.protocol}`,
          createdById: session.user.id,
        },
      });
    if (split.rejected > 0)
      await tx.nonConformity.create({
        data: {
          receiptId: receipt.id,
          receiptLineId: line.id,
          type: "QUANTITY_REJECTED",
          description: input.reason!,
          affectedQuantity: new Prisma.Decimal(split.rejected),
        },
      });
    await tx.receipt.update({
      where: { id: receipt.id },
      data: { state: split.state, decidedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "DECIDE",
        entityType: "Receipt",
        entityId: receipt.id,
        reason: input.reason,
        before: {
          state: receipt.state,
          delivered: line.quantityDelivered.toString(),
        },
        after: split,
      },
    });
  });
  revalidatePath("/recebimentos");
  revalidatePath("/competencias");
  revalidatePath("/estoque");
  revalidatePath("/conformidade");
  revalidatePath("/");
}
