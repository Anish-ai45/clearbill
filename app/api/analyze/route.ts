import { runAnalysis } from "@/server/analyze/run-analysis";
import {
  logAnalyzeError,
  logAnalyzeStart,
} from "@/server/log/analysis-log";
import { saveCase } from "@/server/store/cases";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const formData = await request.formData();
    const demo = formData.get("demo") === "true";
    const file = formData.get("file");

    if (demo) {
      logAnalyzeStart({ demo: true });
      const analysis = await runAnalysis(
        Buffer.from("demo"),
        "application/pdf",
        { demo: true },
      );
      saveCase(analysis);
      return NextResponse.json({
        caseId: analysis.caseId,
        extractionMode: analysis.document.extractionMode,
      });
    }

    if (!(file instanceof File)) {
      logAnalyzeError({
        stage: "request",
        message: "No file uploaded",
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      logAnalyzeError({
        stage: "request",
        message: `File too large (${file.size} bytes)`,
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        { error: "File must be under 10MB" },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type || "application/octet-stream";
    logAnalyzeStart({
      demo: false,
      fileName: file.name,
      mimeType,
      fileSizeBytes: file.size,
    });

    const analysis = await runAnalysis(buffer, mimeType, { demo });
    saveCase(analysis);

    return NextResponse.json({
      caseId: analysis.caseId,
      extractionMode: analysis.document.extractionMode,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Analysis failed unexpectedly";
    logAnalyzeError({
      stage: "analyze",
      message,
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
