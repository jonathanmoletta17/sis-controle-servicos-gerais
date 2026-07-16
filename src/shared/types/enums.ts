// Enums do domínio (SQLite não suporta enums nativos — usamos String).
// Em produção com Postgres, restaurar enums do Prisma.

export type UserRole = "ADMIN" | "FISCAL" | "OPERATOR" | "READER";

export type ContractStatus = "DRAFT" | "ACTIVE" | "SUSPENDED" | "CLOSED";

export type ProductClass =
  | "CONSUMABLE"
  | "UTENSIL"
  | "MACHINE"
  | "EQUIPMENT"
  | "PPE"
  | "UNIFORM"
  | "DOCUMENT";

export type RecurrenceType =
  | "MONTHLY"
  | "BIMONTHLY"
  | "QUARTERLY"
  | "SEMIANNUAL"
  | "ANNUAL"
  | "ON_DEMAND"
  | "DAMAGE"
  | "HYBRID"
  | "ONE_TIME";

export type ScopeType = "CONTRACT" | "LOCATION" | "TEAM" | "ROLE" | "WORKER";

export type ObligationState = "DRAFT" | "ACTIVE" | "SUSPENDED" | "CLOSED";

export type CompetenceState =
  | "PLANNED"
  | "DUE"
  | "PARTIAL"
  | "FULFILLED"
  | "OVERDUE"
  | "WAIVED_JUSTIFIED"
  | "CANCELLED";

export type ReceiptState =
  | "DRAFT"
  | "SUBMITTED"
  | "ACCEPTED"
  | "ACCEPTED_WITH_RESTRICTIONS"
  | "REJECTED"
  | "CANCELLED";

export type NonConformityState =
  | "OPEN"
  | "NOTIFIED"
  | "IN_REMEDIATION"
  | "RESOLVED"
  | "CANCELLED";

export type MovementType =
  | "RECEIPT"
  | "CONSUMPTION"
  | "ALLOCATION"
  | "TRANSFER_IN"
  | "TRANSFER_OUT"
  | "ADJUSTMENT_IN"
  | "ADJUSTMENT_OUT"
  | "RETURN"
  | "LOSS";

export type RequirementKind = "PRODUCT" | "DOCUMENT" | "TRAINING";

export type DocumentState = "MISSING" | "SUBMITTED" | "VALID" | "EXPIRED" | "REJECTED";

export type DecisionState = "OPEN" | "DECIDED" | "SUPERSEDED";

export type ImportState = "RUNNING" | "VALIDATED" | "IMPORTED" | "FAILED";

export type ImportSeverity = "INFO" | "WARNING" | "ERROR";

export type FileAccess = "PUBLIC" | "PRIVATE";

export const USER_ROLES: UserRole[] = ["ADMIN", "FISCAL", "OPERATOR", "READER"];

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  ADMIN: "Administrador",
  FISCAL: "Fiscal",
  OPERATOR: "Operador",
  READER: "Leitura",
};
