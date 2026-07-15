import { describe, expect, it } from "vitest";
import { matchImagesToCatalogRows } from "@/modules/import/infrastructure/workbook-extractor";

describe("associação de imagens aos blocos do catálogo", () => {
  it("associa imagem ancorada dentro do bloco à linha inicial do material", () => {
    const matches = matchImagesToCatalogRows(
      [17, 25, 33, 41],
      [
        { row: 18, imageId: 10 },
        { row: 26, imageId: 11 },
        { row: 34, imageId: 12 },
        { row: 41, imageId: 13 },
      ],
    );
    expect([...matches.entries()]).toEqual([
      [41, 13],
      [17, 10],
      [25, 11],
      [33, 12],
    ]);
  });

  it("ignora imagens decorativas anteriores ao primeiro registro", () => {
    const matches = matchImagesToCatalogRows(
      [17, 25],
      [
        { row: 1, imageId: 90 },
        { row: 17, imageId: 66 },
        { row: 26, imageId: 67 },
      ],
    );
    expect(matches.get(17)).toBe(66);
    expect(matches.get(25)).toBe(67);
    expect([...matches.values()]).not.toContain(90);
  });
});
