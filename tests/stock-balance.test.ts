import { describe, expect, it } from "vitest";
import { signedQuantity, stockBalance } from "@/modules/stock/domain/balance";

describe("razão de estoque", () => {
  it("deriva saldo de entradas e saídas", () =>
    expect(
      stockBalance([
        { type: "RECEIPT", quantity: 10 },
        { type: "ALLOCATION", quantity: 3 },
        { type: "LOSS", quantity: 1 },
      ]),
    ).toBe(6));
  it("não aceita movimento negativo", () =>
    expect(() => signedQuantity("RECEIPT", -1)).toThrow());
});
