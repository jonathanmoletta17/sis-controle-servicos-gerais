import { NextResponse } from "next/server";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

const noStoreHeaders = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { status: "ok", database: "reachable" },
      { headers: noStoreHeaders },
    );
  } catch {
    return NextResponse.json(
      { status: "error", database: "unreachable" },
      { status: 503, headers: noStoreHeaders },
    );
  }
}
