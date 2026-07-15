import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import ExcelJS, { type Cell, type Worksheet } from "exceljs";
import {
  cleanText,
  fingerprint,
  fold,
  inferProductClass,
  inferRecurrence,
  parseQuantity,
  roleFromSheet,
} from "@/modules/import/domain/normalization";
import type {
  CatalogRecord,
  DocumentRequirementRecord,
  ImportIssueRecord,
  LegacyEvent,
  WorkbookExtraction,
} from "@/modules/import/domain/types";

function isMasterCell(cell: Cell): boolean {
  return !cell.isMerged || cell.master.address === cell.address;
}

function cellRow(cell: Cell): number {
  return Number(cell.row);
}

function cellColumn(cell: Cell): number {
  return Number(cell.col);
}

function textAt(worksheet: Worksheet, row: number, column: number): string {
  return cleanText(worksheet.getCell(row, column).value);
}

function findHeader(
  worksheet: Worksheet,
  matcher: (value: string) => boolean,
): Cell | null {
  let found: Cell | null = null;
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    if (found) return;
    row.eachCell({ includeEmpty: false }, (cell) => {
      if (!found && isMasterCell(cell) && matcher(fold(cleanText(cell.value))))
        found = cell;
    });
  });
  return found;
}

function headerColumn(
  worksheet: Worksheet,
  row: number,
  matcher: (value: string) => boolean,
): number | null {
  let result: number | null = null;
  worksheet.getRow(row).eachCell({ includeEmpty: false }, (cell) => {
    if (
      result === null &&
      isMasterCell(cell) &&
      matcher(fold(cleanText(cell.value)))
    ) {
      result = cellColumn(cell);
    }
  });
  return result;
}

function isFooter(value: string): boolean {
  const normalized = fold(value);
  return (
    !normalized ||
    normalized.startsWith("FISCALIZACAO") ||
    normalized.startsWith("REPRESENTANTE") ||
    normalized.startsWith("AS ASSINATURAS") ||
    normalized === "NR 11" ||
    normalized === "NR 35" ||
    normalized.startsWith("DATA DA REVISAO")
  );
}

type ImageOutput = {
  directory: string;
  publicUrlPrefix: string;
};

type WorkbookImage = {
  id: number;
  buffer: Buffer;
  extension: "png" | "jpg" | "gif";
};

function sniffImage(buffer: Buffer): WorkbookImage["extension"] | null {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer.subarray(0, 3).toString("ascii") === "GIF") return "gif";
  return null;
}

export function matchImagesToCatalogRows(
  recordRows: number[],
  placements: Array<{ row: number; imageId: number }>,
): Map<number, number> {
  const sortedRows = [...recordRows].sort((a, b) => a - b);
  const candidates = placements.flatMap((placement) => {
    let recordIndex = -1;
    for (let index = 0; index < sortedRows.length; index += 1) {
      if (sortedRows[index] > placement.row) break;
      recordIndex = index;
    }
    if (recordIndex < 0) return [];
    const recordRow = sortedRows[recordIndex];
    const nextRow = sortedRows[recordIndex + 1];
    const withinBlock = nextRow
      ? placement.row < nextRow
      : placement.row - recordRow <= 10;
    return withinBlock
      ? [{ ...placement, recordRow, distance: placement.row - recordRow }]
      : [];
  });
  candidates.sort((a, b) => a.distance - b.distance || a.row - b.row);
  const matches = new Map<number, number>();
  for (const candidate of candidates) {
    if (!matches.has(candidate.recordRow))
      matches.set(candidate.recordRow, candidate.imageId);
  }
  return matches;
}

function imagesBySourceRow(
  worksheet: Worksheet,
  recordRows: number[],
): Map<number, number> {
  const placements: Array<{ row: number; imageId: number }> = [];
  for (const image of worksheet.getImages()) {
    const imageId = Number(image.imageId);
    // A imagem 0 é o logotipo institucional repetido no cabeçalho das planilhas.
    if (!Number.isFinite(imageId) || imageId === 0) continue;
    placements.push({ row: image.range.tl.nativeRow + 1, imageId });
  }
  return matchImagesToCatalogRows(recordRows, placements);
}

function extractCatalogSheet(worksheet: Worksheet): CatalogRecord[] {
  const header = findHeader(
    worksheet,
    (value) =>
      value === "DESCRICAO MATERIAIS" || value === "DESCRICAO DO MATERIAL",
  );
  if (!header) return [];

  const headerRow = cellRow(header);
  const descriptionCol = cellColumn(header);
  const quantityCol = headerColumn(
    worksheet,
    headerRow,
    (value) =>
      value.startsWith("QUANT") || value === "UNI" || value === "UNIDADE",
  );
  const observationCol = headerColumn(worksheet, headerRow, (value) =>
    value.startsWith("OBSERVA"),
  );
  const deliveryCol = headerColumn(worksheet, headerRow, (value) =>
    value.startsWith("DATA DE ENTREGA"),
  );

  const otherDescriptionColumns: number[] = [];
  worksheet.getRow(headerRow).eachCell({ includeEmpty: false }, (cell) => {
    const value = fold(cleanText(cell.value));
    if (
      isMasterCell(cell) &&
      value === "DESCRICAO" &&
      cellColumn(cell) !== descriptionCol
    ) {
      otherDescriptionColumns.push(cellColumn(cell));
    }
  });
  const specificationCol = otherDescriptionColumns[0] ?? null;
  const role = roleFromSheet(worksheet.name);
  const records: CatalogRecord[] = [];

  for (
    let rowNumber = headerRow + 1;
    rowNumber <= worksheet.rowCount;
    rowNumber += 1
  ) {
    const descriptionCell = worksheet.getCell(rowNumber, descriptionCol);
    if (!isMasterCell(descriptionCell)) continue;
    const name = cleanText(descriptionCell.value);
    if (!name || isFooter(name) || fold(name) === "DESCRICAO MATERIAIS")
      continue;

    const rawQuantity = quantityCol
      ? textAt(worksheet, rowNumber, quantityCol)
      : "1 unidade";
    const specification = specificationCol
      ? textAt(worksheet, rowNumber, specificationCol) || null
      : null;
    const observation = observationCol
      ? textAt(worksheet, rowNumber, observationCol) || null
      : null;
    const legacyEvents: LegacyEvent[] = [];

    if (deliveryCol) {
      for (
        let column = deliveryCol;
        column <= worksheet.columnCount;
        column += 1
      ) {
        const cell = worksheet.getCell(rowNumber, column);
        if (!isMasterCell(cell)) continue;
        const value = cleanText(cell.value);
        if (value)
          legacyEvents.push({
            column: cell.address.replace(String(rowNumber), ""),
            value,
          });
      }
    }

    const { quantity, unitCode } = parseQuantity(rawQuantity);
    const recurrence = inferRecurrence(
      `${rawQuantity} ${specification ?? ""} ${observation ?? ""}`,
      worksheet.name,
    );

    records.push({
      fingerprint: fingerprint(worksheet.name, rowNumber, name, rawQuantity),
      sheet: worksheet.name,
      row: rowNumber,
      name,
      productClass: inferProductClass(worksheet.name, name),
      rawQuantity,
      quantity,
      unitCode,
      specification,
      observation,
      recurrence: recurrence.recurrence,
      intervalMonths: recurrence.intervalMonths,
      needsReview: recurrence.needsReview,
      reviewReasons: recurrence.reviewReasons,
      legacyEvents,
      roleCode: role?.code ?? null,
      sourceImageId: null,
      imageUrl: null,
    });
  }

  const rowImages = imagesBySourceRow(
    worksheet,
    records.map((record) => record.row),
  );
  for (const record of records)
    record.sourceImageId = rowImages.get(record.row) ?? null;
  return records;
}

function documentRole(title: string): { code: string; name: string } {
  const normalized = fold(title)
    .replace(/^.*DOCUMENTACAO\s*/, "")
    .replace(/^[- ]+/, "");
  const lookup: Record<string, { code: string; name: string }> = {
    SUPERVISAO: { code: "SUPERVISAO", name: "Supervisão" },
    ASG: { code: "ASG", name: "Auxiliar de Serviços Gerais" },
    COPA: { code: "COPEIRA", name: "Copeira" },
    MENSAGEIROS: { code: "MENSAGEIRO", name: "Mensageiro" },
    SERVENTES: { code: "SERVENTE", name: "Servente" },
    RECEPCAO: { code: "RECEPCAO", name: "Recepção" },
    JARDINEIRO: { code: "JARDINEIRO", name: "Jardineiro" },
    "SUPERVISAO GERAL": { code: "SUPERVISAO_GERAL", name: "Supervisão geral" },
  };
  return (
    lookup[normalized] ?? {
      code: normalized.replace(/\s+/g, "_"),
      name: normalized,
    }
  );
}

function extractDocumentRequirements(
  worksheet: Worksheet,
): DocumentRequirementRecord[] {
  const titleCells: Cell[] = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      if (
        isMasterCell(cell) &&
        fold(cleanText(cell.value)).includes(
          "CONTROLE DE ENTREGA DE DOCUMENTACAO",
        )
      ) {
        titleCells.push(cell);
      }
    });
  });

  const results: DocumentRequirementRecord[] = [];
  for (const titleCell of titleCells) {
    const role = documentRole(cleanText(titleCell.value));
    let header: Cell | null = null;
    const nextTitleSameColumn = titleCells
      .filter(
        (candidate) =>
          cellColumn(candidate) === cellColumn(titleCell) &&
          cellRow(candidate) > cellRow(titleCell),
      )
      .sort((a, b) => cellRow(a) - cellRow(b))[0];
    const nextTitleRow = nextTitleSameColumn
      ? cellRow(nextTitleSameColumn)
      : null;
    const rowLimit = nextTitleRow ? nextTitleRow - 1 : worksheet.rowCount;

    for (
      let row = cellRow(titleCell) + 1;
      row <= rowLimit && !header;
      row += 1
    ) {
      const cell = worksheet.getCell(row, cellColumn(titleCell));
      if (isMasterCell(cell) && fold(cleanText(cell.value)) === "DESCRICAO")
        header = cell;
    }
    if (!header) continue;

    for (let row = cellRow(header) + 1; row <= rowLimit; row += 1) {
      const cell = worksheet.getCell(row, cellColumn(header));
      if (!isMasterCell(cell)) continue;
      const title = cleanText(cell.value);
      const normalized = fold(title);
      if (!title) continue;
      if (
        normalized.startsWith("FISCALIZACAO") ||
        normalized.startsWith("OS DOCUMENTOS")
      )
        break;
      if (
        normalized === "DESCRICAO" ||
        normalized.startsWith("NOME DO COLABORADOR")
      )
        continue;
      results.push({
        fingerprint: fingerprint(worksheet.name, row, role.code, title),
        sheet: worksheet.name,
        row,
        roleCode: role.code,
        roleName: role.name,
        kind:
          normalized.includes("CURSO") || normalized.includes("NORMA")
            ? "TRAINING"
            : "DOCUMENT",
        title,
        notes: null,
      });
    }
  }

  return results;
}

export async function extractWorkbook(
  filePath: string,
  options?: { imageOutput?: ImageOutput },
): Promise<WorkbookExtraction> {
  const bytes = await fs.readFile(filePath);
  const sourceSha256 = createHash("sha256").update(bytes).digest("hex");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes as unknown as ExcelJS.Buffer);

  const catalog = workbook.worksheets
    .filter((worksheet) => fold(worksheet.name) !== "DOCUMENTOS")
    .flatMap(extractCatalogSheet);

  if (options?.imageOutput) {
    await fs.mkdir(options.imageOutput.directory, { recursive: true });
    const media = new Map<number, WorkbookImage>();
    for (const record of catalog) {
      if (record.sourceImageId === null) continue;
      let source = media.get(record.sourceImageId);
      if (!source) {
        const image = workbook.getImage(record.sourceImageId);
        const buffer = image.buffer
          ? Buffer.from(image.buffer)
          : image.base64
            ? Buffer.from(image.base64, "base64")
            : image.filename
              ? await fs.readFile(image.filename)
              : null;
        if (!buffer) continue;
        const extension = sniffImage(buffer);
        if (!extension) continue;
        source = { id: record.sourceImageId, buffer, extension };
        media.set(record.sourceImageId, source);
      }
      const fileName = `${record.fingerprint}.${source.extension}`;
      await fs.writeFile(path.join(options.imageOutput.directory, fileName), source.buffer);
      record.imageUrl = `${options.imageOutput.publicUrlPrefix.replace(/\/$/, "")}/${fileName}`;
    }
  }
  const documentSheet = workbook.worksheets.find(
    (worksheet) => fold(worksheet.name) === "DOCUMENTOS",
  );
  const documents = documentSheet
    ? extractDocumentRequirements(documentSheet)
    : [];
  const issues: ImportIssueRecord[] = [];

  for (const record of catalog) {
    if (!record.rawQuantity) {
      issues.push({
        severity: "WARNING",
        code: "MISSING_QUANTITY",
        sheet: record.sheet,
        row: record.row,
        message:
          "Item sem quantidade explícita; valor 1 é apenas placeholder de importação.",
      });
    }
    for (const reason of record.reviewReasons) {
      issues.push({
        severity: "WARNING",
        code: "RULE_REVIEW_REQUIRED",
        sheet: record.sheet,
        row: record.row,
        message: reason,
        rawValue: record.rawQuantity,
      });
    }
    for (const event of record.legacyEvents) {
      const normalized = fold(event.value);
      if (/^NAO$|^N O$|AINDA TEMOS|APENAS|SO \d|\?{2,}/.test(normalized)) {
        issues.push({
          severity: "INFO",
          code: "LEGACY_UNSTRUCTURED_EVENT",
          sheet: record.sheet,
          row: record.row,
          message:
            "Evento legado mantido como evidência e não promovido automaticamente a recebimento.",
          rawValue: event.value,
        });
      }
    }
  }

  const contractReferences = new Set<string>();
  workbook.worksheets.forEach((worksheet) => {
    worksheet.eachRow({ includeEmpty: false }, (row) => {
      row.eachCell({ includeEmpty: false }, (cell) => {
        if (!isMasterCell(cell)) return;
        const matches = cleanText(cell.value).match(/\b\d{3}\/20\d{2}\b/g);
        matches?.forEach((value) => contractReferences.add(value));
      });
    });
  });
  if (contractReferences.size > 1) {
    issues.push({
      severity: "ERROR",
      code: "MULTIPLE_CONTRACT_REFERENCES",
      message: `A fonte contém contratos divergentes: ${[...contractReferences].sort().join(", ")}.`,
    });
  }

  const usedMediaIds = new Set(
    catalog.flatMap((record) =>
      record.sourceImageId === null ? [] : [record.sourceImageId],
    ),
  );
  const nonLogoMediaIds = new Set(
    workbook.worksheets.flatMap((worksheet) =>
      worksheet
        .getImages()
        .map((image) => Number(image.imageId))
        .filter((imageId) => Number.isFinite(imageId) && imageId !== 0),
    ),
  );

  return {
    sourceFile: path.basename(filePath),
    sourceSha256,
    sheetCount: workbook.worksheets.length,
    catalog,
    documents,
    issues,
    embeddedMediaCount: usedMediaIds.size,
    workbookMediaCount: workbook.model.media.length,
    unmappedEmbeddedMediaCount: [...nonLogoMediaIds].filter(
      (imageId) => !usedMediaIds.has(imageId),
    ).length,
    catalogWithEmbeddedImage: catalog.filter((record) => record.sourceImageId !== null)
      .length,
  };
}
