"use client";

import { ProcessingOverlay } from "@/components/ProcessingOverlay";
import { ReportView } from "@/components/ReportView";
import type { AnalysisResult } from "@/shared/types/eob";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function AnalyzePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [caseId, setCaseId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    params.then(({ id }) => setCaseId(id));
  }, [params]);

  useEffect(() => {
    if (!caseId) return;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/cases/${caseId}`);
        const payload = (await response.json()) as AnalysisResult & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Report not found");
        setAnalysis(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load report");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [caseId]);

  if (loading) {
    return (
      <div className="relative min-h-screen">
        <div className="mesh" />
        <ProcessingOverlay show message="Building your report…" />
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 px-4">
        <div className="mesh" />
        <p className="relative z-[1] max-w-md text-center text-[var(--muted)]">
          {error ?? "Report unavailable. Cases are kept for 24 hours — upload again if expired."}
        </p>
        <Link
          href="/"
          className="relative z-[1] font-semibold text-[var(--accent)] hover:underline"
        >
          Upload again
        </Link>
      </div>
    );
  }

  return <ReportView analysis={analysis} />;
}
