import { createCipheriv, createHash, createHmac, randomBytes } from "node:crypto";

function secret(): Buffer {
  const value =
    process.env.PII_ENCRYPTION_KEY ??
    process.env.AUTH_SECRET ??
    process.env.NEXTAUTH_SECRET;
  if (!value)
    throw new Error(
      "PII_ENCRYPTION_KEY, AUTH_SECRET ou NEXTAUTH_SECRET não configurado.",
    );
  return createHash("sha256").update(value).digest();
}

export function normalizeCpf(value: string): string {
  return value.replace(/\D/g, "");
}

export function isValidCpf(value: string): boolean {
  const cpf = normalizeCpf(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (length: number) => {
    let total = 0;
    for (let index = 0; index < length; index += 1)
      total += Number(cpf[index]) * (length + 1 - index);
    const rest = (total * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

export function protectCpf(value: string) {
  const cpf = normalizeCpf(value);
  if (!isValidCpf(cpf)) throw new Error("CPF inválido.");
  const key = secret();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(cpf, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encrypted: [iv, tag, encrypted].map((part) => part.toString("base64url")).join("."),
    hash: createHmac("sha256", key).update(cpf).digest("hex"),
    last4: cpf.slice(-4),
  };
}
