import type { RecurrenceType } from "@prisma/client";

const intervals: Partial<Record<RecurrenceType, number>> = {
  MONTHLY: 1,
  BIMONTHLY: 2,
  QUARTERLY: 3,
  SEMIANNUAL: 6,
  ANNUAL: 12,
};

export function occursInMonth(
  recurrence: RecurrenceType,
  month: number,
  intervalMonths?: number | null,
) {
  if (!Number.isInteger(month) || month < 1 || month > 12)
    throw new Error("Mês inválido");
  const interval = intervalMonths ?? intervals[recurrence];
  if (!interval) return false;
  return (month - 1) % interval === 0;
}

export function competenceState(dueAt: Date, now = new Date()) {
  return dueAt.getTime() < now.getTime()
    ? ("OVERDUE" as const)
    : ("PLANNED" as const);
}
