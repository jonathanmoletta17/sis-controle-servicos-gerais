import type {
  ProductClass,
  RecurrenceType,
  RequirementKind,
} from "@prisma/client";

export type LegacyEvent = {
  column: string;
  value: string;
};

export type CatalogRecord = {
  fingerprint: string;
  sheet: string;
  row: number;
  name: string;
  productClass: ProductClass;
  rawQuantity: string;
  quantity: number;
  unitCode: string;
  specification: string | null;
  observation: string | null;
  recurrence: RecurrenceType;
  intervalMonths: number | null;
  needsReview: boolean;
  reviewReasons: string[];
  legacyEvents: LegacyEvent[];
  roleCode: string | null;
  sourceImageId: number | null;
  imageUrl: string | null;
};

export type DocumentRequirementRecord = {
  fingerprint: string;
  sheet: string;
  row: number;
  roleCode: string;
  roleName: string;
  kind: RequirementKind;
  title: string;
  notes: string | null;
};

export type ImportIssueRecord = {
  severity: "INFO" | "WARNING" | "ERROR";
  code: string;
  sheet?: string;
  row?: number;
  message: string;
  rawValue?: string;
};

export type WorkbookExtraction = {
  sourceFile: string;
  sourceSha256: string;
  sheetCount: number;
  catalog: CatalogRecord[];
  documents: DocumentRequirementRecord[];
  issues: ImportIssueRecord[];
  embeddedMediaCount: number;
  workbookMediaCount: number;
  unmappedEmbeddedMediaCount: number;
  catalogWithEmbeddedImage: number;
};
