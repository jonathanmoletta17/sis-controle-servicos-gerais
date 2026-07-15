"use server";

import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/shared/infrastructure/db";
import { requireRole } from "@/shared/auth/dal";
import { protectCpf } from "@/shared/security/pii";
import {
  deletePrivateFile,
  storePrivateFile,
} from "@/shared/infrastructure/file-storage";

export async function createWorker(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const input = z
    .object({
      name: z.string().trim().min(3).max(180),
      cpf: z.string().trim().min(11).max(18),
      contractId: z.string().cuid(),
      companyId: z.string().cuid(),
      roleProfileId: z.string().cuid(),
      startsAt: z.string().date(),
      notes: z.string().trim().max(1000).optional(),
    })
    .parse({
      name: formData.get("name"),
      cpf: formData.get("cpf"),
      contractId: formData.get("contractId"),
      companyId: formData.get("companyId"),
      roleProfileId: formData.get("roleProfileId"),
      startsAt: formData.get("startsAt"),
      notes: formData.get("notes") || undefined,
    });
  const role = await db.roleProfile.findFirstOrThrow({
    where: {
      id: input.roleProfileId,
      OR: [{ contractId: input.contractId }, { contractId: null }],
    },
    include: {
      requirements: { where: { kind: { in: ["DOCUMENT", "TRAINING"] } } },
    },
  });
  const cpf = protectCpf(input.cpf);
  const company = await db.company.findUniqueOrThrow({ where: { id: input.companyId } });
  const worker = await db.$transaction(async (tx) => {
    const created = await tx.worker.create({
      data: {
        name: input.name,
        cpfEncrypted: cpf.encrypted,
        cpfHash: cpf.hash,
        cpfLast4: cpf.last4,
        contractId: input.contractId,
        companyId: company.id,
        roleProfileId: role.id,
        startsAt: new Date(`${input.startsAt}T12:00:00Z`),
        notes: input.notes,
        documents: {
          create: role.requirements.map((req) => ({
            requirementId: req.id,
            title: req.title,
            state: "MISSING",
          })),
        },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "CREATE",
        entityType: "Worker",
        entityId: created.id,
        after: {
          name: created.name,
          cpfLast4: created.cpfLast4,
          companyId: company.id,
          role: role.code,
          documents: role.requirements.length,
        },
      },
    });
    return created;
  });
  revalidatePath("/colaboradores");
  revalidatePath("/terceirizados");
  revalidatePath("/conformidade");
  redirect(`/terceirizados/${worker.id}`);
}

export async function reviewWorkerDocument(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  const input = z
    .object({
      id: z.string().cuid(),
      workerId: z.string().cuid(),
      state: z.enum(["SUBMITTED", "VALID", "EXPIRED", "REJECTED"]),
      expiresAt: z.string().optional(),
      notes: z.string().trim().max(1000).optional(),
    })
    .parse({
      id: formData.get("id"),
      workerId: formData.get("workerId"),
      state: formData.get("state"),
      expiresAt: formData.get("expiresAt") || undefined,
      notes: formData.get("notes") || undefined,
    });
  const before = await db.workerDocument.findFirstOrThrow({
    where: { id: input.id, workerId: input.workerId },
  });
  if (input.state === "VALID" && !before.fileId)
    throw new Error("Anexe a evidência antes de validar o documento.");
  await db.$transaction([
    db.workerDocument.update({
      where: { id: input.id },
      data: {
        state: input.state,
        expiresAt: input.expiresAt
          ? new Date(`${input.expiresAt}T23:59:59Z`)
          : null,
        reviewedAt: new Date(),
        reviewNotes: input.notes,
      },
    }),
    db.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "REVIEW",
        entityType: "WorkerDocument",
        entityId: input.id,
        reason: input.notes,
        before: JSON.parse(JSON.stringify(before)),
        after: input,
      },
    }),
  ]);
  revalidatePath(`/colaboradores/${input.workerId}`);
  revalidatePath(`/terceirizados/${input.workerId}`);
  revalidatePath("/conformidade");
  redirect(`/terceirizados/${input.workerId}`);
}

const acceptedFiles = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);
function hasExpectedSignature(bytes: Buffer, mime: string) {
  if (mime === "application/pdf")
    return bytes.subarray(0, 4).toString("ascii") === "%PDF";
  if (mime === "image/jpeg")
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png")
    return bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return false;
}

export async function uploadWorkerDocument(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const ids = z
    .object({ id: z.string().cuid(), workerId: z.string().cuid() })
    .parse({ id: formData.get("id"), workerId: formData.get("workerId") });
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0)
    throw new Error("Selecione um arquivo.");
  const max = Number(process.env.UPLOAD_MAX_BYTES ?? 10 * 1024 * 1024);
  const extension = acceptedFiles.get(file.type);
  if (!extension)
    throw new Error("Formato não permitido. Use PDF, JPG ou PNG.");
  if (file.size > max)
    throw new Error(`Arquivo excede ${Math.floor(max / 1024 / 1024)} MB.`);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!hasExpectedSignature(bytes, file.type))
    throw new Error(
      "Conteúdo do arquivo não corresponde ao formato declarado.",
    );
  const document = await db.workerDocument.findFirstOrThrow({
    where: { id: ids.id, workerId: ids.workerId },
  });
  const storageKey = `worker-documents/${ids.workerId}/${randomUUID()}.${extension}`;
  const stored = await storePrivateFile(storageKey, bytes, file.type);
  let objectId: string | null = null;
  try {
    const object = await db.fileObject.create({
      data: {
        storageKey,
        url: stored.url,
        mimeType: file.type,
        sizeBytes: file.size,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        originalName: path.basename(file.name).slice(0, 240),
        createdById: session.user.id,
        metadata: { storage: stored.storage },
      },
    });
    objectId = object.id;
    await db.$transaction([
      db.workerDocument.update({
        where: { id: document.id },
        data: { fileId: object.id, state: "SUBMITTED" },
      }),
      db.auditLog.create({
        data: {
          actorId: session.user.id,
          action: "UPLOAD",
          entityType: "WorkerDocument",
          entityId: document.id,
          after: {
            fileId: object.id,
            mimeType: file.type,
            size: file.size,
            sha256: object.sha256,
          },
        },
      }),
    ]);
  } catch (error) {
    if (objectId) {
      await db.fileObject.delete({ where: { id: objectId } }).catch(() => undefined);
    }
    await deletePrivateFile(stored.storageKey, stored.url).catch(() => undefined);
    throw error;
  }
  revalidatePath(`/colaboradores/${ids.workerId}`);
  revalidatePath(`/terceirizados/${ids.workerId}`);
  revalidatePath("/conformidade");
  redirect(`/terceirizados/${ids.workerId}`);
}

export async function allocateProduct(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const raw = z
    .object({
      workerId: z.string().cuid(),
      productId: z.string().cuid(),
      quantity: z.coerce.number().positive().max(10000),
      deliveredAt: z.string().date(),
      receiptConfirmed: z.enum(["yes", "no"]).default("no"),
      returnTo: z.enum(["deliveries", "worker"]).default("worker"),
      notes: z.string().trim().max(1000).optional(),
    })
    .parse({
      workerId: formData.get("workerId"),
      productId: formData.get("productId"),
      quantity: formData.get("quantity"),
      deliveredAt: formData.get("deliveredAt"),
      receiptConfirmed: formData.get("receiptConfirmed") || "no",
      returnTo: formData.get("returnTo") || "worker",
      notes: formData.get("notes") || undefined,
    });
  const input = raw;
  const [worker, product] = await Promise.all([
    db.worker.findUniqueOrThrow({ where: { id: input.workerId } }),
    db.product.findUniqueOrThrow({ where: { id: input.productId } }),
  ]);
  const proof = formData.get("proof");
  let proofObjectId: string | null = null;
  let proofStorage: { storageKey: string; url: string | null } | null = null;
  if (proof instanceof File && proof.size > 0) {
    if (!acceptedFiles.has(proof.type) || proof.type === "application/pdf")
      throw new Error("A foto da entrega deve ser JPG ou PNG.");
    const max = Number(process.env.UPLOAD_MAX_BYTES ?? 10 * 1024 * 1024);
    if (proof.size > max) throw new Error("Foto da entrega excede o limite permitido.");
    const bytes = Buffer.from(await proof.arrayBuffer());
    if (!hasExpectedSignature(bytes, proof.type)) throw new Error("Arquivo de foto inválido.");
    const extension = acceptedFiles.get(proof.type)!;
    const storageKey = `delivery-proofs/${input.workerId}/${randomUUID()}.${extension}`;
    const stored = await storePrivateFile(storageKey, bytes, proof.type);
    proofStorage = stored;
    try {
      const object = await db.fileObject.create({ data: {
        storageKey, url: stored.url, mimeType: proof.type, sizeBytes: proof.size,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        originalName: path.basename(proof.name).slice(0, 240), createdById: session.user.id,
        metadata: { storage: stored.storage, kind: "delivery-proof" },
      }});
      proofObjectId = object.id;
    } catch (error) {
      await deletePrivateFile(stored.storageKey, stored.url).catch(() => undefined);
      throw error;
    }
  }
  try {
    await db.$transaction(async (tx) => {
      await tx.individualAllocation.create({
        data: {
          workerId: worker.id,
          productId: product.id,
          quantity: new Prisma.Decimal(input.quantity),
          unitCode: product.unitCode,
          allocatedAt: new Date(`${input.deliveredAt}T12:00:00Z`),
          receiptConfirmedAt: input.receiptConfirmed === "yes" ? new Date() : null,
          proofFileId: proofObjectId,
          notes: input.notes,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.user.id,
          action: "DELIVER_TO_WORKER",
          entityType: "Worker",
          entityId: worker.id,
          reason: input.notes,
          after: {
            productId: product.id,
            quantity: input.quantity,
            receiptConfirmed: input.receiptConfirmed,
          },
        },
      });
    });
  } catch (error) {
    if (proofObjectId) {
      await db.fileObject.delete({ where: { id: proofObjectId } }).catch(() => undefined);
    }
    if (proofStorage) {
      await deletePrivateFile(proofStorage.storageKey, proofStorage.url).catch(
        () => undefined,
      );
    }
    throw error;
  }
  revalidatePath(`/colaboradores/${worker.id}`);
  revalidatePath(`/terceirizados/${worker.id}`);
  revalidatePath("/entregas");
  redirect(input.returnTo === "deliveries" ? "/entregas" : `/terceirizados/${worker.id}`);
}
