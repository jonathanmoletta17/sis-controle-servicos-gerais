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

export type WorkerFormState = { error: string | null };
export type WorkerMutationState = { error: string | null };

async function resolveContractId(roleContractId: string | null): Promise<string> {
  if (roleContractId) return roleContractId;
  const contracts = await db.contract.findMany({ select: { id: true } });
  if (contracts.length !== 1) {
    throw new Error(
      "Não foi possível determinar o contrato automaticamente. Vincule a função a um contrato ou mantenha apenas um contrato cadastrado.",
    );
  }
  return contracts[0]!.id;
}

export async function createWorker(
  _previousState: WorkerFormState,
  formData: FormData,
): Promise<WorkerFormState> {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  let workerId: string;
  let photoObjectId: string | null = null;
  let photoStorage: { storageKey: string; url: string | null } | null = null;
  try {
    const input = z
      .object({
        name: z.string().trim().min(3).max(180),
        cpf: z.string().trim().min(11).max(18),
        roleProfileId: z.string().cuid(),
        startsAt: z.string().date(),
        notes: z.string().trim().max(1000).optional(),
      })
      .parse({
        name: formData.get("name"),
        cpf: formData.get("cpf"),
        roleProfileId: formData.get("roleProfileId"),
        startsAt: formData.get("startsAt"),
        notes: formData.get("notes") || undefined,
      });
    const role = await db.roleProfile.findFirst({
      where: { id: input.roleProfileId, active: true },
      include: {
        requirements: { where: { kind: { in: ["DOCUMENT", "TRAINING"] } } },
      },
    });
    if (!role) throw new Error("Função não encontrada ou inativa.");
    const contractId = await resolveContractId(role.contractId);
    const photo = formData.get("photo");
    if (photo instanceof File && photo.size > 0) {
      if (!acceptedFiles.has(photo.type) || photo.type === "application/pdf")
        throw new Error("A foto deve ser JPG ou PNG.");
      const max = Number(process.env.UPLOAD_MAX_BYTES ?? 10 * 1024 * 1024);
      if (photo.size > max)
        throw new Error(`Foto excede ${Math.floor(max / 1024 / 1024)} MB.`);
      const bytes = Buffer.from(await photo.arrayBuffer());
      if (!hasExpectedSignature(bytes, photo.type))
        throw new Error("Arquivo de foto inválido.");
      const extension = acceptedFiles.get(photo.type)!;
      const storageKey = `worker-photos/${randomUUID()}.${extension}`;
      const stored = await storePrivateFile(storageKey, bytes, photo.type);
      photoStorage = stored;
      const object = await db.fileObject.create({
        data: {
          storageKey,
          url: stored.url,
          mimeType: photo.type,
          sizeBytes: photo.size,
          sha256: createHash("sha256").update(bytes).digest("hex"),
          originalName: path.basename(photo.name).slice(0, 240),
          createdById: session.user.id,
          metadata: { storage: stored.storage, kind: "worker-photo" },
        },
      });
      photoObjectId = object.id;
    }
    const cpf = protectCpf(input.cpf);
    const worker = await db.$transaction(async (tx) => {
      const created = await tx.worker.create({
        data: {
          name: input.name,
          cpfEncrypted: cpf.encrypted,
          cpfHash: cpf.hash,
          cpfLast4: cpf.last4,
          contractId,
          roleProfileId: role.id,
          photoFileId: photoObjectId,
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
            role: role.code,
            documents: role.requirements.length,
            photo: !!photoObjectId,
          },
        },
      });
      return created;
    });
    workerId = worker.id;
  } catch (error) {
    if (photoObjectId) {
      await db.fileObject.delete({ where: { id: photoObjectId } }).catch(() => undefined);
    }
    if (photoStorage) {
      await deletePrivateFile(photoStorage.storageKey, photoStorage.url).catch(() => undefined);
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Já existe um terceirizado cadastrado com este CPF." };
    }
    if (error instanceof z.ZodError) {
      return { error: "Revise os campos obrigatórios e tente novamente." };
    }
    return {
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar o terceirizado.",
    };
  }
  revalidatePath("/colaboradores");
  revalidatePath("/terceirizados");
  revalidatePath("/conformidade");
  redirect(`/terceirizados/${workerId}`);
}

export async function updateWorker(
  _previousState: WorkerMutationState,
  formData: FormData,
): Promise<WorkerMutationState> {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  let workerId = "";
  try {
    const input = z.object({
      id: z.string().cuid(),
      name: z.string().trim().min(3).max(180),
      companyId: z.string().cuid(),
      roleProfileId: z.string().cuid(),
      startsAt: z.string().date(),
      notes: z.string().trim().max(1000).optional(),
      reason: z.string().trim().min(3).max(500),
    }).parse({
      id: formData.get("id"),
      name: formData.get("name"),
      companyId: formData.get("companyId"),
      roleProfileId: formData.get("roleProfileId"),
      startsAt: formData.get("startsAt"),
      notes: formData.get("notes") || undefined,
      reason: formData.get("reason"),
    });
    workerId = input.id;
    const current = await db.worker.findUnique({
      where: { id: input.id },
      include: { documents: { select: { requirementId: true } } },
    });
    if (!current) throw new Error("Terceirizado não encontrado.");
    const [role, company, contract] = await Promise.all([
      db.roleProfile.findFirst({
        where: {
          id: input.roleProfileId,
          active: true,
          OR: [{ contractId: current.contractId }, { contractId: null }],
        },
        include: {
          requirements: { where: { kind: { in: ["DOCUMENT", "TRAINING"] } } },
        },
      }),
      db.company.findFirst({ where: { id: input.companyId, active: true } }),
      db.contract.findUnique({ where: { id: current.contractId } }),
    ]);
    if (!role) throw new Error("A função selecionada não pertence ao contrato.");
    if (!company) throw new Error("Empresa não encontrada ou inativa.");
    if (contract?.companyId && contract.companyId !== company.id) {
      throw new Error("A empresa selecionada não pertence ao contrato.");
    }
    const existingRequirementIds = new Set(
      current.documents.map((document) => document.requirementId).filter(Boolean),
    );
    const missingRequirements = role.requirements.filter(
      (requirement) => !existingRequirementIds.has(requirement.id),
    );
    await db.$transaction(async (tx) => {
      const updated = await tx.worker.update({
        where: { id: current.id },
        data: {
          name: input.name,
          companyId: company.id,
          roleProfileId: role.id,
          startsAt: new Date(`${input.startsAt}T12:00:00Z`),
          notes: input.notes,
        },
      });
      if (missingRequirements.length) {
        await tx.workerDocument.createMany({
          data: missingRequirements.map((requirement) => ({
            workerId: current.id,
            requirementId: requirement.id,
            title: requirement.title,
            state: "MISSING",
          })),
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: session.user.id,
          action: "UPDATE",
          entityType: "Worker",
          entityId: current.id,
          reason: input.reason,
          before: {
            name: current.name,
            companyId: current.companyId,
            roleProfileId: current.roleProfileId,
            startsAt: current.startsAt?.toISOString(),
            notes: current.notes,
          },
          after: {
            name: updated.name,
            companyId: updated.companyId,
            roleProfileId: updated.roleProfileId,
            startsAt: updated.startsAt?.toISOString(),
            notes: updated.notes,
            newDocuments: missingRequirements.length,
          },
        },
      });
    });
  } catch (error) {
    return { error: workerMutationError(error) };
  }
  revalidateWorker(workerId);
  redirect(`/terceirizados/${workerId}`);
}

export async function deactivateWorker(
  _previousState: WorkerMutationState,
  formData: FormData,
): Promise<WorkerMutationState> {
  return setWorkerActive(formData, false);
}

export async function reactivateWorker(
  _previousState: WorkerMutationState,
  formData: FormData,
): Promise<WorkerMutationState> {
  return setWorkerActive(formData, true);
}

async function setWorkerActive(
  formData: FormData,
  active: boolean,
): Promise<WorkerMutationState> {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  let workerId = "";
  try {
    const input = z.object({
      id: z.string().cuid(),
      reason: z.string().trim().min(3).max(500),
      endsAt: z.string().date().optional(),
    }).parse({
      id: formData.get("id"),
      reason: formData.get("reason"),
      endsAt: formData.get("endsAt") || undefined,
    });
    workerId = input.id;
    const current = await db.worker.findUnique({ where: { id: input.id } });
    if (!current) throw new Error("Terceirizado não encontrado.");
    if (current.active === active) {
      throw new Error(active ? "O terceirizado já está ativo." : "O terceirizado já está desligado.");
    }
    const updated = await db.$transaction(async (tx) => {
      const worker = await tx.worker.update({
        where: { id: current.id },
        data: {
          active,
          endsAt: active ? null : new Date(`${input.endsAt ?? new Date().toISOString().slice(0, 10)}T12:00:00Z`),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.user.id,
          action: active ? "REACTIVATE" : "DEACTIVATE",
          entityType: "Worker",
          entityId: current.id,
          reason: input.reason,
          before: { active: current.active, endsAt: current.endsAt?.toISOString() },
          after: { active: worker.active, endsAt: worker.endsAt?.toISOString() },
        },
      });
      return worker;
    });
    void updated;
  } catch (error) {
    return { error: workerMutationError(error) };
  }
  revalidateWorker(workerId);
  redirect(`/terceirizados/${workerId}`);
}

function workerMutationError(error: unknown) {
  if (error instanceof z.ZodError) return "Revise os campos obrigatórios e tente novamente.";
  if (error instanceof Error) return error.message;
  return "Não foi possível atualizar o terceirizado.";
}

function revalidateWorker(workerId: string) {
  revalidatePath("/");
  revalidatePath("/colaboradores");
  revalidatePath("/terceirizados");
  revalidatePath(`/colaboradores/${workerId}`);
  revalidatePath(`/terceirizados/${workerId}`);
  revalidatePath("/checklists");
  revalidatePath("/pendencias");
  revalidatePath("/entregas");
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
    db.worker.findFirstOrThrow({ where: { id: input.workerId, active: true } }),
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

export async function confirmDelivery(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const input = z.object({ id: z.string().cuid(), returnTo: z.string().max(1000).optional() }).parse({ id: formData.get("id"), returnTo: formData.get("returnTo") || undefined });
  const current = await db.individualAllocation.findFirstOrThrow({ where: { id: input.id, voidedAt: null } });
  if (!current.receiptConfirmedAt) {
    await db.$transaction([
      db.individualAllocation.update({ where: { id: current.id }, data: { receiptConfirmedAt: new Date() } }),
      db.auditLog.create({ data: {
        actorId: session.user.id,
        action: "CONFIRM_RECEIPT",
        entityType: "IndividualAllocation",
        entityId: current.id,
        after: { workerId: current.workerId, receiptConfirmed: true },
      }}),
    ]);
  }
  revalidatePath("/entregas");
  revalidatePath(`/terceirizados/${current.workerId}`);
  revalidatePath("/pendencias");
  redirect(safeDeliveriesReturnTo(input.returnTo));
}

export async function voidDelivery(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  const input = z.object({
    id: z.string().cuid(),
    reason: z.string().trim().min(3).max(500),
    returnTo: z.string().max(1000).optional(),
  }).parse({ id: formData.get("id"), reason: formData.get("reason"), returnTo: formData.get("returnTo") || undefined });
  const current = await db.individualAllocation.findFirstOrThrow({ where: { id: input.id, voidedAt: null } });
  const voidedAt = new Date();
  await db.$transaction([
    db.individualAllocation.update({ where: { id: current.id }, data: { voidedAt, voidReason: input.reason } }),
    db.auditLog.create({ data: {
      actorId: session.user.id,
      action: "VOID",
      entityType: "IndividualAllocation",
      entityId: current.id,
      reason: input.reason,
      before: { workerId: current.workerId, productId: current.productId, quantity: current.quantity.toString() },
      after: { voidedAt: voidedAt.toISOString() },
    }}),
  ]);
  revalidatePath("/");
  revalidatePath("/entregas");
  revalidatePath(`/terceirizados/${current.workerId}`);
  revalidatePath("/checklists");
  revalidatePath("/pendencias");
  redirect(safeDeliveriesReturnTo(input.returnTo));
}

function safeDeliveriesReturnTo(value?: string) {
  if (!value || value === "/entregas") return "/entregas";
  if (!value.startsWith("/entregas?") || value.startsWith("//")) return "/entregas";
  return value;
}
