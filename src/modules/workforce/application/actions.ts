"use server";

import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/shared/infrastructure/db";
import { requireRole } from "@/shared/auth/dal";
import { stockBalance } from "@/modules/stock/domain/balance";

export async function createWorker(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const input = z
    .object({
      name: z.string().trim().min(3).max(180),
      contractId: z.string().cuid(),
      roleProfileId: z.string().cuid(),
    })
    .parse({
      name: formData.get("name"),
      contractId: formData.get("contractId"),
      roleProfileId: formData.get("roleProfileId"),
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
  const worker = await db.$transaction(async (tx) => {
    const created = await tx.worker.create({
      data: {
        name: input.name,
        contractId: input.contractId,
        roleProfileId: role.id,
        startsAt: new Date(),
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
          role: role.code,
          documents: role.requirements.length,
        },
      },
    });
    return created;
  });
  revalidatePath("/colaboradores");
  revalidatePath("/conformidade");
  void worker.id;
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
  revalidatePath("/conformidade");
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
  const diskPath = path.resolve(process.cwd(), "data/private", storageKey);
  await fs.mkdir(path.dirname(diskPath), { recursive: true });
  await fs.writeFile(diskPath, bytes, { flag: "wx" });
  try {
    const object = await db.fileObject.create({
      data: {
        storageKey,
        mimeType: file.type,
        sizeBytes: file.size,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        originalName: path.basename(file.name).slice(0, 240),
        createdById: session.user.id,
        metadata: { storage: "local-private" },
      },
    });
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
    await fs.unlink(diskPath).catch(() => undefined);
    throw error;
  }
  revalidatePath(`/colaboradores/${ids.workerId}`);
  revalidatePath("/conformidade");
}

export async function allocateProduct(formData: FormData) {
  const session = await requireRole(["ADMIN", "FISCAL", "OPERATOR"]);
  const raw = z
    .object({
      workerId: z.string().cuid(),
      stockKey: z.string().regex(/^c[^:]+:c[^:]+$/),
      quantity: z.coerce.number().positive().max(10000),
      notes: z.string().trim().max(1000).optional(),
    })
    .parse({
      workerId: formData.get("workerId"),
      stockKey: formData.get("stockKey"),
      quantity: formData.get("quantity"),
      notes: formData.get("notes") || undefined,
    });
  const [productId, locationId] = raw.stockKey.split(":");
  const input = { ...raw, productId, locationId };
  const [worker, product, movements] = await Promise.all([
    db.worker.findUniqueOrThrow({ where: { id: input.workerId } }),
    db.product.findUniqueOrThrow({ where: { id: input.productId } }),
    db.stockMovement.findMany({
      where: { productId: input.productId, locationId: input.locationId },
    }),
  ]);
  const balance = stockBalance(
    movements.map((movement) => ({
      type: movement.type,
      quantity: Number(movement.quantity),
    })),
  );
  if (product.class !== "PPE" && product.class !== "UNIFORM") {
    throw new Error(
      "Somente uniforme ou EPI pode ser alocado individualmente.",
    );
  }
  if (input.quantity > balance)
    throw new Error(`Saldo insuficiente: ${balance} ${product.unitCode}.`);
  await db.$transaction(async (tx) => {
    await tx.individualAllocation.create({
      data: {
        workerId: worker.id,
        productId: product.id,
        quantity: new Prisma.Decimal(input.quantity),
        unitCode: product.unitCode,
        allocatedAt: new Date(),
        notes: input.notes,
      },
    });
    await tx.stockMovement.create({
      data: {
        productId: product.id,
        locationId: input.locationId,
        type: "ALLOCATION",
        quantity: new Prisma.Decimal(input.quantity),
        unitCode: product.unitCode,
        occurredAt: new Date(),
        reason: `Alocação para ${worker.name}`,
        createdById: session.user.id,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "ALLOCATE",
        entityType: "Worker",
        entityId: worker.id,
        reason: input.notes,
        after: {
          productId: product.id,
          quantity: input.quantity,
          locationId: input.locationId,
        },
      },
    });
  });
  revalidatePath(`/colaboradores/${worker.id}`);
  revalidatePath("/estoque");
}
