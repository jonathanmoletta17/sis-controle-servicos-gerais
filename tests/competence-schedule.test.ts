import { describe, expect, it } from "vitest";
import {
  competenceState,
  occursInMonth,
} from "@/modules/competence/domain/schedule";

describe("agenda de competências", () => {
  it("agenda recorrências em seus ciclos sem inventar eventos sob demanda", () => {
    expect(occursInMonth("MONTHLY", 8)).toBe(true);
    expect(occursInMonth("QUARTERLY", 4)).toBe(true);
    expect(occursInMonth("QUARTERLY", 5)).toBe(false);
    expect(occursInMonth("ON_DEMAND", 1)).toBe(false);
    expect(occursInMonth("DAMAGE", 1)).toBe(false);
  });
  it("usa o intervalo explícito quando fornecido", () =>
    expect(occursInMonth("HYBRID", 7, 6)).toBe(true));
  it("marca vencimento passado como atrasado", () =>
    expect(
      competenceState(new Date("2025-01-01"), new Date("2025-02-01")),
    ).toBe("OVERDUE"));
});
