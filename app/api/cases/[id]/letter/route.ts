import {
  buildProviderResubmitLetter,
  canGenerateProviderResubmitLetter,
} from "@/server/letters/provider-resubmit";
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
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  if (!canGenerateProviderResubmitLetter(analysis)) {
    return NextResponse.json(
      {
        error:
          "Letter template not available for this route yet. Use the call script for now.",
      },
      { status: 400 },
    );
  }

  const letter = buildProviderResubmitLetter(analysis);
  const filename = `clearbill-resubmit-${analysis.route.carcMatched ?? "claim"}.txt`;

  return new NextResponse(letter, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
