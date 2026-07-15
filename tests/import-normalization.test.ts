import { describe, expect, it } from "vitest";
import {
  inferRecurrence,
  parseQuantity,
} from "@/modules/import/domain/normalization";

describe("normalização da planilha", () => {
  it("preserva quantidade e unidade", () => {
    expect(parseQuantity("80 litros/mês")).toEqual({
      quantity: 80,
      unitCode: "L",
    });
    expect(parseQuantity("03 PARES")).toEqual({ quantity: 3, unitCode: "PAR" });
  });

  it("marca mensal combinado com trimestral para decisão", () => {
    const result = inferRecurrence(
      "15 litros/mês - reposição trimestral",
      "MATERIAIS MENSAIS",
    );
    expect(result.recurrence).toBe("QUARTERLY");
    expect(result.intervalMonths).toBe(3);
    expect(result.needsReview).toBe(true);
  });

  it("representa recorrência mais necessidade como híbrida", () => {
    const result = inferRecurrence(
      "reposição trimestral ou quando necessário",
      "MATERIAIS MENSAIS",
    );
    expect(result.recurrence).toBe("HYBRID");
    expect(result.needsReview).toBe(true);
  });
});
