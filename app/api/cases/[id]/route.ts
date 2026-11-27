import { getCase } from "@/server/store/cases";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const analysis = getCase(id);

  if (!analysis) {
    return NextResponse.json({ error: "Case not found or expired" }, { status: 404 });
  }

  return NextResponse.json(analysis);
}
