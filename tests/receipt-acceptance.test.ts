import { describe, expect, it } from "vitest";
import { splitAcceptance } from "@/modules/receipt/domain/acceptance";
describe("aceite fiscal", () => {
  it("separa aceite integral", () =>
    expect(splitAcceptance(10, 10)).toEqual({
      accepted: 10,
      rejected: 0,
      state: "ACCEPTED",
    }));
  it("separa aceite parcial", () =>
    expect(splitAcceptance(10, 7)).toEqual({
      accepted: 7,
      rejected: 3,
      state: "ACCEPTED_WITH_RESTRICTIONS",
    }));
  it("impede aceite superior ao entregue", () =>
    expect(() => splitAcceptance(10, 11)).toThrow());
});
