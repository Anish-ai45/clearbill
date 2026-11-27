import { getCase } from "@/server/store/cases";
import {
  listOutcomesForCase,
  saveOutcome,
  type OutcomeStatus,
  type UserAction,
} from "@/server/store/outcomes";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const USER_ACTIONS = new Set<UserAction>([
  "call_provider",
  "file_appeal",
  "pay",
  "unsure",
  "other",
]);

const OUTCOME_STATUSES = new Set<OutcomeStatus>([
  "won",
  "lost",
  "pending",
  "unknown",
]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      caseId?: string;
      userAction?: string;
      outcome?: string | null;
      notes?: string | null;
    };

    if (!body.caseId || !body.userAction) {
      return NextResponse.json(
        { error: "caseId and userAction are required" },
        { status: 400 },
      );
    }

    if (!USER_ACTIONS.has(body.userAction as UserAction)) {
      return NextResponse.json({ error: "Invalid userAction" }, { status: 400 });
    }

    if (
      body.outcome != null &&
      !OUTCOME_STATUSES.has(body.outcome as OutcomeStatus)
    ) {
      return NextResponse.json({ error: "Invalid outcome" }, { status: 400 });
    }

    const analysis = getCase(body.caseId);
    if (!analysis) {
      return NextResponse.json({ error: "Case not found" }, { status: 404 });
    }

    const record = saveOutcome({
      caseId: body.caseId,
      userAction: body.userAction as UserAction,
      outcome: (body.outcome as OutcomeStatus | null) ?? "pending",
      notes: body.notes ?? null,
    });

    return NextResponse.json({ ok: true, outcome: record });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save outcome",
      },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const caseId = new URL(request.url).searchParams.get("caseId");
  if (!caseId) {
    return NextResponse.json({ error: "caseId is required" }, { status: 400 });
  }

  const outcomes = listOutcomesForCase(caseId);
  return NextResponse.json({ caseId, outcomes });
}
