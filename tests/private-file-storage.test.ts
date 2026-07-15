import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  deletePrivateFile,
  readPrivateFile,
  storePrivateFile,
} from "@/shared/infrastructure/file-storage";

const storageKey = "tests/private-file-storage.txt";

describe("armazenamento privado local", () => {
  afterEach(async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.VERCEL;
    await fs.rm(path.resolve(process.cwd(), "data/private/tests"), {
      recursive: true,
      force: true,
    });
  });

  it("grava, lê e remove o arquivo sem deixá-lo acessível no disco", async () => {
    const stored = await storePrivateFile(
      storageKey,
      Buffer.from("evidência"),
      "text/plain",
    );
    expect(stored.storage).toBe("local-private");
    const loaded = await readPrivateFile(storageKey, stored.url);
    expect(loaded && Buffer.from(loaded.body as Buffer).toString()).toBe(
      "evidência",
    );

    await deletePrivateFile(storageKey, stored.url);

    await expect(readPrivateFile(storageKey, stored.url)).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("rejeita caminhos que escapam da área privada", async () => {
    await expect(deletePrivateFile("../fora.txt", null)).rejects.toThrow(
      "Chave inválida",
    );
  });
});
