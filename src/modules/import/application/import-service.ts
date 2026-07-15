import { Prisma, type PrismaClient } from "@prisma/client";
import { slug } from "@/modules/import/domain/normalization";
import type { WorkbookExtraction } from "@/modules/import/domain/types";

const PARSER_VERSION = "1.1.0";

export async function persistWorkbookExtraction(
  db: PrismaClient,
  extraction: WorkbookExtraction,
) {
  const company =
    (await db.company.findFirst({
      where: { legalName: "CAROLDO — confirmar razão social" },
    })) ??
    (await db.company.create({
      data: {
        legalName: "CAROLDO — confirmar razão social",
        tradeName: "CAROLDO",
      },
    }));

  const contract = await db.contract.upsert({
    where: { number: "A-CONFIRMAR-XLSX-2026" },
    update: {
      sourceNotes:
        "Fonte contém referências contratuais divergentes; decisão obrigatória antes da ativação.",
    },
    create: {
      number: "A-CONFIRMAR-XLSX-2026",
      title: "Serviços Gerais — contrato a confirmar",
      object:
        "Prestação de serviços gerais, materiais, equipamentos, uniformes/EPI e documentação",
      companyId: company.id,
      sourceNotes:
        "Fonte contém referências contratuais divergentes; decisão obrigatória antes da ativação.",
    },
  });

  const location = await db.location.upsert({
    where: {
      contractId_code: { contractId: contract.id, code: "SEDE-A-CONFIRMAR" },
    },
    update: {},
    create: {
      contractId: contract.id,
      code: "SEDE-A-CONFIRMAR",
      name: "Destino a confirmar",
    },
  });

  const run = await db.importRun.create({
    data: {
      contractId: contract.id,
      sourceFile: extraction.sourceFile,
      sourceSha256: extraction.sourceSha256,
      parserVersion: PARSER_VERSION,
      sheetCount: extraction.sheetCount,
      recordCount: extraction.catalog.length + extraction.documents.length,
      warningCount: extraction.issues.filter(
        (issue) => issue.severity === "WARNING",
      ).length,
      errorCount: extraction.issues.filter(
        (issue) => issue.severity === "ERROR",
      ).length,
    },
  });

  let importedCount = 0;
  try {
    for (const issue of extraction.issues) {
      await db.importIssue.create({
        data: {
          importRunId: run.id,
          severity: issue.severity,
          code: issue.code,
          sheet: issue.sheet,
          sourceRow: issue.row,
          message: issue.message,
          rawValue: issue.rawValue,
        },
      });
    }

    const roleIds = new Map<string, string>();
    for (const role of new Map([
      ...extraction.catalog
        .filter((record) => record.roleCode)
        .map((record) => [record.roleCode!, record.roleCode!] as const),
      ...extraction.documents.map(
        (record) => [record.roleCode, record.roleName] as const,
      ),
    ])) {
      const profile = await db.roleProfile.upsert({
        where: { contractId_code: { contractId: contract.id, code: role[0] } },
        update: { name: role[1] },
        create: { contractId: contract.id, code: role[0], name: role[1] },
      });
      roleIds.set(role[0], profile.id);
    }

    const categoryCache = new Map<string, string>();
    for (const record of extraction.catalog) {
      const categoryCode = record.productClass;
      let categoryId = categoryCache.get(categoryCode);
      if (!categoryId) {
        const category = await db.productCategory.upsert({
          where: { code: categoryCode },
          update: {},
          create: {
            code: categoryCode,
            name: categoryCode.replaceAll("_", " "),
          },
        });
        categoryId = category.id;
        categoryCache.set(categoryCode, category.id);
      }

      const product = await db.product.upsert({
        where: { sourceFingerprint: record.fingerprint },
        update: {
          name: record.name,
          specification: record.specification,
          unitCode: record.unitCode,
          publicImageUrl: record.imageUrl,
        },
        create: {
          code: `${slug(record.name).slice(0, 46)}-${record.fingerprint.slice(0, 8)}`,
          name: record.name,
          class: record.productClass,
          categoryId,
          specification: record.specification,
          packaging: record.observation,
          unitCode: record.unitCode,
          publicImageUrl: record.imageUrl,
          sourceSheet: record.sheet,
          sourceRow: record.row,
          sourceFingerprint: record.fingerprint,
        },
      });

      const roleProfileId = record.roleCode
        ? roleIds.get(record.roleCode)
        : null;
      const existingObligation = await db.obligation.findFirst({
        where: {
          contractId: contract.id,
          sourceSheet: record.sheet,
          sourceRow: record.row,
        },
      });
      const obligationData = {
        contractId: contract.id,
        productId: product.id,
        locationId: roleProfileId ? null : location.id,
        roleProfileId: roleProfileId ?? null,
        scopeType: roleProfileId ? ("ROLE" as const) : ("CONTRACT" as const),
        recurrence: record.recurrence,
        baseQuantity: new Prisma.Decimal(record.quantity),
        unitCode: record.unitCode,
        intervalMonths: record.intervalMonths,
        allowStockJustification: false,
        replacementSlaHours:
          record.productClass === "MACHINE" ||
          record.productClass === "EQUIPMENT"
            ? 24
            : null,
        needsReview:
          record.needsReview ||
          extraction.issues.some((issue) => issue.severity === "ERROR"),
        reviewReason: [
          ...record.reviewReasons,
          "Contrato e escopo precisam ser confirmados.",
        ].join(" "),
        rawRule: record.rawQuantity,
        sourceSheet: record.sheet,
        sourceRow: record.row,
      };
      if (existingObligation) {
        await db.obligation.update({
          where: { id: existingObligation.id },
          data: obligationData,
        });
      } else {
        await db.obligation.create({ data: obligationData });
      }

      if (roleProfileId) {
        const existingRequirement = await db.roleRequirement.findFirst({
          where: {
            roleProfileId,
            sourceSheet: record.sheet,
            sourceRow: record.row,
          },
        });
        const requirementData = {
          roleProfileId,
          kind: "PRODUCT" as const,
          productId: product.id,
          title: record.name,
          quantity: new Prisma.Decimal(record.quantity),
          unitCode: record.unitCode,
          notes: record.observation,
          sourceSheet: record.sheet,
          sourceRow: record.row,
        };
        if (existingRequirement) {
          await db.roleRequirement.update({
            where: { id: existingRequirement.id },
            data: requirementData,
          });
        } else {
          await db.roleRequirement.create({ data: requirementData });
        }
      }

      await db.importRecord.create({
        data: {
          importRunId: run.id,
          sheet: record.sheet,
          sourceRow: record.row,
          fingerprint: record.fingerprint,
          recordType: "CATALOG",
          rawData: JSON.parse(JSON.stringify(record)),
          normalizedData: {
            productId: product.id,
            quantity: record.quantity,
            unitCode: record.unitCode,
            recurrence: record.recurrence,
          },
          entityType: "Product",
          entityId: product.id,
          confidence: new Prisma.Decimal(record.needsReview ? 0.6 : 0.9),
        },
      });
      importedCount += 1;
    }

    for (const record of extraction.documents) {
      const roleProfileId = roleIds.get(record.roleCode);
      if (!roleProfileId) continue;
      const existing = await db.roleRequirement.findFirst({
        where: {
          roleProfileId,
          sourceSheet: record.sheet,
          sourceRow: record.row,
        },
      });
      const data = {
        roleProfileId,
        kind: record.kind,
        documentCode: `${record.roleCode}-${record.fingerprint.slice(0, 8)}`,
        title: record.title,
        notes: record.notes,
        sourceSheet: record.sheet,
        sourceRow: record.row,
      };
      const requirement = existing
        ? await db.roleRequirement.update({ where: { id: existing.id }, data })
        : await db.roleRequirement.create({ data });
      await db.importRecord.create({
        data: {
          importRunId: run.id,
          sheet: record.sheet,
          sourceRow: record.row,
          fingerprint: record.fingerprint,
          recordType: "ROLE_REQUIREMENT",
          rawData: JSON.parse(JSON.stringify(record)),
          entityType: "RoleRequirement",
          entityId: requirement.id,
          confidence: new Prisma.Decimal(0.9),
        },
      });
      importedCount += 1;
    }

    await db.importRun.update({
      where: { id: run.id },
      data: { state: "IMPORTED", importedCount, finishedAt: new Date() },
    });
    return { runId: run.id, contractId: contract.id, importedCount };
  } catch (error) {
    await db.importRun.update({
      where: { id: run.id },
      data: { state: "FAILED", importedCount, finishedAt: new Date() },
    });
    throw error;
  }
}
