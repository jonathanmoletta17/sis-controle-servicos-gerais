import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { extractWorkbook } from "@/modules/import/infrastructure/workbook-extractor";
import { persistWorkbookExtraction } from "@/modules/import/application/import-service";

const validateOnly = process.argv.includes("--validate-only");
const sourcePath = path.resolve(
  process.cwd(),
  process.env.SOURCE_XLSX_PATH ??
    "data/raw/CHECKLISTS-CAROLDO-servicosGerais.xlsx",
);
const expectedHash = process.env.EXPECTED_SOURCE_SHA256;

async function main() {
  await fs.access(sourcePath);
  const extraction = await extractWorkbook(
    sourcePath,
    validateOnly
      ? undefined
      : {
          imageOutput: {
            directory: path.resolve(process.cwd(), "public/catalog/items"),
            publicUrlPrefix: "/catalog/items",
          },
        },
  );
  if (expectedHash && extraction.sourceSha256 !== expectedHash) {
    throw new Error(
      `Hash da planilha divergente. Esperado ${expectedHash}; recebido ${extraction.sourceSha256}.`,
    );
  }

  const summary = {
    source: sourcePath,
    sha256: extraction.sourceSha256,
    sheets: extraction.sheetCount,
    catalogRecords: extraction.catalog.length,
    documentRequirements: extraction.documents.length,
    catalogWithEmbeddedImage: extraction.catalogWithEmbeddedImage,
    catalogWithoutEmbeddedImage:
      extraction.catalog.length - extraction.catalogWithEmbeddedImage,
    embeddedMediaUsed: extraction.embeddedMediaCount,
    workbookMediaFiles: extraction.workbookMediaCount,
    unmappedNonLogoMedia: extraction.unmappedEmbeddedMediaCount,
    issues: {
      error: extraction.issues.filter((issue) => issue.severity === "ERROR")
        .length,
      warning: extraction.issues.filter((issue) => issue.severity === "WARNING")
        .length,
      info: extraction.issues.filter((issue) => issue.severity === "INFO")
        .length,
    },
  };

  await fs.mkdir(path.resolve(process.cwd(), "data/import-runs"), {
    recursive: true,
  });
  await fs.writeFile(
    path.resolve(process.cwd(), "data/import-runs/latest-validation.json"),
    JSON.stringify({ summary, extraction }, null, 2),
    "utf8",
  );

  if (validateOnly) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  const db = new PrismaClient();
  try {
    const result = await persistWorkbookExtraction(db, extraction);
    console.log(JSON.stringify({ ...summary, ...result }, null, 2));
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
