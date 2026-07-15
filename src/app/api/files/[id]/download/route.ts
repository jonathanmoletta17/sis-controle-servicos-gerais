import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/shared/auth/options";
import { db } from "@/shared/infrastructure/db";
import { readPrivateFile } from "@/shared/infrastructure/file-storage";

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
  try {
    const stored = await readPrivateFile(file.storageKey, file.url);
    if (!stored) throw new Error("Conteúdo indisponível");
    const safeName = file.originalName.replace(/[\r\n"\\]/g, "_");
    return new Response(stored.body, {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
        ...(stored.etag ? { ETag: stored.etag } : {}),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Conteúdo indisponível" },
      { status: 404 },
    );
  }
}
