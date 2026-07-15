import { createHash } from "node:crypto";
import type { ProductClass, RecurrenceType } from "@prisma/client";

export function cleanText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string")
      return value.text.trim();
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText
        .map((part) =>
          typeof part === "object" && part && "text" in part
            ? String(part.text)
            : "",
        )
        .join("")
        .trim();
    }
    if ("result" in value) return cleanText(value.result);
  }
  return String(value).replace(/\s+/g, " ").trim();
}

export function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

export function slug(value: string): string {
  return fold(value).toLowerCase().replace(/\s+/g, "-");
}

export function fingerprint(...parts: Array<string | number | null>): string {
  return createHash("sha256").update(parts.join("|")).digest("hex");
}

export function parseQuantity(raw: string): {
  quantity: number;
  unitCode: string;
} {
  const normalized = fold(raw);
  const match = raw.match(/\d+(?:[.,]\d+)?/);
  const quantity = match ? Number(match[0].replace(",", ".")) : 1;

  let unitCode = "UN";
  if (/LITRO/.test(normalized)) unitCode = "L";
  else if (/QUILO|KG/.test(normalized)) unitCode = "KG";
  else if (/PARES?/.test(normalized)) unitCode = "PAR";
  else if (/ROLOS?/.test(normalized)) unitCode = "ROLO";
  else if (/PACOTES?/.test(normalized)) unitCode = "PCT";
  else if (/CAIXAS?/.test(normalized)) unitCode = "CX";
  else if (/GALAO|BOMBONA/.test(normalized)) unitCode = "GL";
  else if (/FRASCOS?/.test(normalized)) unitCode = "FR";

  return {
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    unitCode,
  };
}

export function inferRecurrence(
  raw: string,
  sheet: string,
): {
  recurrence: RecurrenceType;
  intervalMonths: number | null;
  needsReview: boolean;
  reviewReasons: string[];
} {
  const text = fold(`${raw} ${sheet}`);
  const reasons: string[] = [];
  const monthlyBasis = /\/MES|POR MES|MENSAIS|MENSAL/.test(text);
  const whenNeeded = /QUANDO NECESSARIO|NECESSIDADE/.test(text);
  const damage = /AVARIA|DANIFICAD|SUBSTITUI/.test(text);

  let recurrence: RecurrenceType = "ONE_TIME";
  let intervalMonths: number | null = null;

  if (/BIMESTRAL/.test(text)) {
    recurrence = whenNeeded ? "HYBRID" : "BIMONTHLY";
    intervalMonths = 2;
  } else if (/TRIMESTRAL/.test(text)) {
    recurrence = whenNeeded ? "HYBRID" : "QUARTERLY";
    intervalMonths = 3;
  } else if (/SEMESTRAL/.test(text)) {
    recurrence = whenNeeded ? "HYBRID" : "SEMIANNUAL";
    intervalMonths = 6;
  } else if (damage) {
    recurrence = whenNeeded ? "HYBRID" : "DAMAGE";
  } else if (whenNeeded && monthlyBasis) {
    recurrence = "HYBRID";
    intervalMonths = 1;
  } else if (whenNeeded) {
    recurrence = "ON_DEMAND";
  } else if (monthlyBasis || fold(sheet).includes("MATERIAIS MENSAIS")) {
    recurrence = "MONTHLY";
    intervalMonths = 1;
  }

  if (monthlyBasis && intervalMonths && intervalMonths > 1) {
    reasons.push(
      "Quantidade mensal combinada com ciclo de reposição maior; quantidade por ciclo precisa de decisão.",
    );
  }
  if (whenNeeded && intervalMonths) {
    reasons.push(
      "Regra combina recorrência e reposição por necessidade; gatilhos precisam ser formalizados.",
    );
  }
  if (/PROPORCIONAL/.test(text)) {
    reasons.push(
      "A fonte menciona proporcionalidade sem fórmula ou data de corte.",
    );
  }

  return {
    recurrence,
    intervalMonths,
    needsReview: reasons.length > 0,
    reviewReasons: reasons,
  };
}

export function inferProductClass(sheet: string, name: string): ProductClass {
  const source = fold(`${sheet} ${name}`);
  if (source.includes("MATERIAIS MENSAIS")) return "CONSUMABLE";
  if (source.includes("MAQUINAS")) return "MACHINE";
  if (
    source.includes("EQUIPAMENTOS JARDINAGEM") ||
    source.includes("EQUIPAMENTOS SERVENTES")
  ) {
    return "EQUIPMENT";
  }
  if (source.includes("UNIFORMES") || source.includes("EPI")) {
    if (
      /LUVA|OCULOS|RESPIRADOR|CINTO DE SEGURANCA|CAPACETE|CAPA DE SEGURANCA|BOTINA|BOTAS PVC|PROTETOR AURICULAR|AVENTAL DE RASPA/.test(
        source,
      )
    ) {
      return "PPE";
    }
    return "UNIFORM";
  }
  return "UTENSIL";
}

export function roleFromSheet(
  sheet: string,
): { code: string; name: string } | null {
  const value = fold(sheet);
  if (value.includes("JARDINEIR"))
    return { code: "JARDINEIRO", name: "Jardineiro" };
  if (value.includes("SERVENT")) return { code: "SERVENTE", name: "Servente" };
  if (value.includes("ASGS") || value.endsWith("ASG"))
    return { code: "ASG", name: "Auxiliar de Serviços Gerais" };
  if (value.includes("MENSAGEIR"))
    return { code: "MENSAGEIRO", name: "Mensageiro" };
  if (value.includes("SUP") && value.includes("FEM"))
    return { code: "SUPERVISAO_F", name: "Supervisão feminina" };
  if (value.includes("SUP"))
    return { code: "SUPERVISAO_M", name: "Supervisão masculina" };
  if (value.includes("RECEP") && value.includes("FEM"))
    return { code: "RECEPCAO_F", name: "Recepção feminina" };
  if (value.includes("RECEP"))
    return { code: "RECEPCAO_M", name: "Recepção masculina" };
  if (value.includes("COPEIR")) return { code: "COPEIRA", name: "Copeira" };
  return null;
}
