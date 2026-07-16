// Permissões do sistema de Serviços Gerais (roles: ADMIN, FISCAL, OPERATOR, READER)
import type { UserRole } from "@/shared/types/enums";

export function canWrite(role?: string | null): boolean {
  return role === "ADMIN" || role === "FISCAL" || role === "OPERATOR";
}

export function isAdmin(role?: string | null): boolean {
  return role === "ADMIN";
}

export function isFiscal(role?: string | null): boolean {
  return role === "ADMIN" || role === "FISCAL";
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrador",
  FISCAL: "Fiscal",
  OPERATOR: "Operador",
  READER: "Leitura",
};
