import { beforeEach, describe, expect, it } from "vitest";
import { isValidCpf, normalizeCpf, protectCpf } from "@/shared/security/pii";

describe("proteção de CPF", () => {
  beforeEach(() => {
    process.env.PII_ENCRYPTION_KEY = "segredo-de-teste-com-mais-de-trinta-e-dois-caracteres";
  });

  it("valida e normaliza CPF", () => {
    expect(normalizeCpf("529.982.247-25")).toBe("52998224725");
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("111.111.111-11")).toBe(false);
  });

  it("não preserva o CPF em texto claro", () => {
    const protectedCpf = protectCpf("529.982.247-25");
    expect(protectedCpf.encrypted).not.toContain("52998224725");
    expect(protectedCpf.hash).toHaveLength(64);
    expect(protectedCpf.last4).toBe("4725");
  });
});
