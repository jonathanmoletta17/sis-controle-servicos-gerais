import fs from "node:fs/promises";
import path from "node:path";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/shared/auth/options";
import { db } from "@/shared/infrastructure/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  const file = await db.fileObject.findUnique({ where: { id } });
  if (!file)
    return NextResponse.json(
      { error: "Arquivo não encontrado" },
      { status: 404 },
    );
  const base = path.resolve(process.cwd(), "data/private");
  const target = path.resolve(base, file.storageKey);
  if (!target.startsWith(`${base}${path.sep}`))
    return NextResponse.json({ error: "Chave inválida" }, { status: 400 });
  try {
    const bytes = await fs.readFile(target);
    const safeName = file.originalName.replace(/[\r\n"\\]/g, "_");
    return new Response(bytes, {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(bytes.length),
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Conteúdo indisponível" },
      { status: 404 },
    );
  }
}
