"use client";

import { OutcomeButtons } from "@/components/OutcomeButtons";
import { BrandLogo } from "@/components/Brand";
import { Toast } from "@/components/Toast";
import {
  actorShort,
  amountAtStake,
  buildCallScript,
  buildNextMoves,
  confidenceLabel,
  confidencePercent,
  hasLetterTemplate,
  decisionHeadline,
  decisionSubtext,
  formatCaseId,
  formatMoney,
  letterTitle,
  primaryDeniedLine,
  riskLabel,
  whyRouteText,
} from "@/frontend/lib/report-helpers";
import type { AnalysisResult } from "@/shared/types/eob";
import Link from "next/link";
import { useEffect, useState } from "react";

type TabId = "steps" | "script" | "why";

function CountUpAmount({ value }: { value: number }) {
  const [display, setDisplay] = useState<number | null>(null);

  useEffect(() => {
    let current = 0;
    const step = Math.max(12, Math.ceil(value / 15));
    const tick = () => {
      current += step;
      if (current >= value) {
        setDisplay(value);
        return;
      }
      setDisplay(current);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value]);

  return <>{formatMoney(display ?? value)}</>;
}

export function ReportView({ analysis }: { analysis: AnalysisResult }) {
  const [tab, setTab] = useState<TabId>("steps");
  const [toast, setToast] = useState<string | null>(null);

  const code = analysis.route.carcMatched ?? "—";
  const stake = amountAtStake(analysis);
  const deniedLine = primaryDeniedLine(analysis);
  const headline = decisionHeadline(analysis);
  const script = buildCallScript(analysis);
  const moves = buildNextMoves(analysis);
  const confidence = confidencePercent(analysis);
  const ringDegrees = Math.round(confidence * 3.6);
  const confidenceBadge = confidenceLabel(analysis);
  const canDownloadLetter = hasLetterTemplate(analysis);
  const isResubmit = analysis.route.fixType === "resubmit";

  async function copyScript() {
    try {
      await navigator.clipboard.writeText(script);
      setToast("Call script copied");
      setTab("script");
    } catch {
      setToast("Copy failed");
    }
  }

  async function downloadLetter() {
    try {
      const response = await fetch(`/api/cases/${analysis.caseId}/letter`);
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Letter download failed");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `clearbill-resubmit-${analysis.route.carcMatched ?? "claim"}.txt`;
      anchor.click();
      URL.revokeObjectURL(url);
      setToast("Letter downloaded");
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : "Letter download failed",
      );
    }
  }

  return (
    <div className="cb-desk min-h-screen">
      <Toast message={toast} onDone={() => setToast(null)} />

      <div className="grid min-h-screen lg:grid-cols-[240px_1fr]">
        <aside className="cb-sidebar hidden flex-col gap-2 px-4 py-6 lg:flex">
          <div className="mb-6 px-2">
            <BrandLogo size="sm" />
          </div>

          <span className="flex items-center gap-2.5 rounded-xl bg-[rgba(59,111,246,0.15)] px-3.5 py-2.5 text-sm font-semibold text-white">
            <GridIcon />
            Claim desk
          </span>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition hover:bg-sidebar-2 hover:text-[#cbd5e1]"
          >
            <UploadIcon />
            Upload new
          </Link>
          <button
            type="button"
            onClick={() => setTab("steps")}
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition hover:bg-sidebar-2 hover:text-[#cbd5e1]"
          >
            <ClockIcon />
            Deadlines
          </button>

          <div className="mt-5 flex-1">
            <p className="mb-2.5 px-3.5 text-[10px] font-bold uppercase tracking-widest text-[#4a5568]">
              Recent cases
            </p>
            <div className="rounded-xl border border-[rgba(59,111,246,0.3)] bg-[rgba(59,111,246,0.12)] px-3.5 py-3">
              <b className="block text-[13px] text-[#e2e8f0]">
                {analysis.document.payer ?? "Current case"}
              </b>
              <span className="text-[11px] text-[#64748b]">
                {code} · {analysis.route.fixType === "resubmit" ? "Resubmit" : "Action"}
              </span>
            </div>
          </div>
        </aside>

        <div className="flex min-h-screen flex-col pb-36">
          <header className="flex flex-wrap items-center gap-3 border-b border-line bg-white px-6 py-4">
            <Link
              href="/"
              className="rounded-[10px] border border-line px-3.5 py-2 text-[13px] font-semibold text-muted transition hover:border-accent hover:text-ink"
            >
              ← Back
            </Link>
            <span className="rounded-lg bg-accent-soft px-3 py-1.5 font-mono text-[13px] font-semibold text-accent">
              {formatCaseId(analysis.caseId)}
            </span>
            {analysis.route.fixType !== "pay" ? (
              <span className="cb-pill-warn inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
                <span className="h-1.5 w-1.5 animate-[pulse-ring_1.5s_infinite] rounded-full bg-amber-text" />
                Action required
              </span>
            ) : null}
            <span
              className={`${
                confidenceBadge.tone === "good" ? "cb-pill-good" : "cb-pill-warn"
              } inline-flex rounded-full px-3 py-1 text-[11px] font-bold`}
            >
              {confidenceBadge.text}
            </span>
            <span className="flex-1" />
            <div
              className="confidence-wrap"
              title="Extraction confidence"
              style={{ ["--ring-deg" as string]: `${ringDegrees}deg` }}
            >
              <div className="confidence-ring" />
              <span>{confidence}%</span>
            </div>
          </header>

          {analysis.document.extractionMode === "demo" ? (
            <div className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Sample case — this is example data, not your document. Upload your EOB to analyze
              it. Routing logic below is the same either way.
            </div>
          ) : (
            <div className="mx-5 mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
              Analyzed from your upload — AI read your document; routing uses deterministic rules.
            </div>
          )}

          {analysis.document.extractionConfidence < 0.7 ? (
            <div className="mx-5 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Low extraction confidence — double-check amounts and codes against your original
              document before acting.
            </div>
          ) : null}

          <div className="grid flex-1 gap-5 p-5 xl:grid-cols-[340px_1fr_300px]">
            <section className="flex flex-col overflow-hidden rounded-[20px] border border-line bg-white shadow-[0_8px_32px_rgba(12,18,34,0.06)]">
              <div className="flex items-center justify-between border-b border-line bg-[#fafbfd] px-4 py-3.5">
                <h3 className="text-[11px] font-bold uppercase tracking-widest text-muted">
                  Source document
                </h3>
                {code !== "—" ? (
                  <span className="cb-pill-warn rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                    {code}
                  </span>
                ) : null}
              </div>
              <div className="relative flex-1 bg-[#f8fafc] p-4">
                <div className="relative overflow-hidden rounded-xl bg-white p-4 text-xs leading-relaxed shadow-sm">
                  <div className="scan-line pointer-events-none absolute left-0 right-0 z-[2] h-0.5 bg-gradient-to-r from-transparent via-cyan to-transparent" />
                  <p className="mb-3 text-muted">
                    <strong className="text-ink">EXPLANATION OF BENEFITS</strong>
                    <br />
                    {analysis.document.payer ?? "Unknown payer"}
                    {analysis.document.claimNumber ? ` · #${analysis.document.claimNumber}` : ""}
                  </p>
                  {analysis.document.lines.map((line) => {
                    const isHot =
                      deniedLine?.lineNumber === line.lineNumber ||
                      line.carc?.includes(code);
                    const codes = [...(line.carc ?? []), ...(line.rarc ?? [])].join(" ");
                    const owes =
                      line.patientResponsibility != null
                        ? formatMoney(line.patientResponsibility)
                        : null;
                    const denied = (line.carc?.length ?? 0) > 0 && line.paid === 0;

                    return (
                      <div
                        key={line.lineNumber}
                        className={`mb-2 rounded-[10px] border px-3 py-2.5 transition ${
                          isHot ? "cb-doc-hot scale-[1.02]" : "border-transparent"
                        }`}
                      >
                        Line {line.lineNumber}
                        {line.cptHcpcs ? (
                          <>
                            {" "}
                            · <code>{line.cptHcpcs}</code>
                          </>
                        ) : null}
                        {line.description ? ` ${line.description}` : ""}
                        {denied ? (
                          <>
                            <br />
                            <strong>Denied</strong>
                            {codes ? (
                              <>
                                {" "}
                                <code>{codes}</code>
                              </>
                            ) : null}
                          </>
                        ) : owes ? (
                          <>
                            {" "}
                            · You owe <strong>{owes}</strong>
                          </>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <article className="cb-decision-hero relative overflow-hidden rounded-[22px] border border-line bg-white p-7 shadow-[0_12px_40px_rgba(12,18,34,0.07)]">
                <span className="cb-pill-good inline-flex rounded-full px-3 py-1 text-[11px] font-bold">
                  Decision ready
                </span>
                <h2 className="mb-3 mt-3 max-w-xl whitespace-pre-line text-[clamp(24px,3vw,32px)] font-extrabold leading-tight tracking-tight text-ink">
                  {headline}
                </h2>
                <p className="max-w-lg text-[15px] leading-relaxed text-muted">
                  {decisionSubtext(analysis)}
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={copyScript}
                    className="cb-btn-dark inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(12,18,34,0.25)]"
                  >
                    <CopyIcon />
                    Copy call script
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("why")}
                    className="rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-muted transition hover:border-accent hover:text-accent"
                  >
                    {isResubmit ? "Why not appeal?" : "Why this route?"}
                  </button>
                </div>
              </article>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <MetricCard icon="👤" label="Who acts" value={actorShort(analysis.route.actor)} />
                <MetricCard
                  icon="💰"
                  label="At stake"
                  value={<CountUpAmount value={stake} />}
                  warn
                />
                <MetricCard icon="#" label="Code" value={code} mono />
                <MetricCard icon="⏱" label="Risk" value={riskLabel(analysis)} good />
              </div>

              <div className="overflow-hidden rounded-[20px] border border-line bg-white shadow-[0_8px_24px_rgba(12,18,34,0.05)]">
                <div className="flex gap-1 border-b border-line bg-[#f8fafc] p-1.5">
                  {(
                    [
                      ["steps", "Next moves"],
                      ["script", "Call script"],
                      ["why", "Why this route"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={`flex-1 rounded-xl px-3 py-3 text-[13px] font-bold transition ${
                        tab === id
                          ? "bg-white text-ink shadow-[0_4px_12px_rgba(12,18,34,0.08)]"
                          : "text-muted"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {tab === "steps" ? (
                  <ul className="grid gap-3.5 p-5">
                    {moves.map((move, index) => (
                      <li
                        key={move.title}
                        className="grid grid-cols-[36px_1fr] items-start gap-3.5 rounded-[14px] border border-line bg-[#f8fafc] p-3.5 transition hover:translate-x-1 hover:border-[rgba(59,111,246,0.2)] hover:bg-accent-soft"
                      >
                        <span className="cb-move-num grid h-9 w-9 place-items-center rounded-xl text-sm font-extrabold">
                          {index + 1}
                        </span>
                        <div>
                          <b className="block text-sm text-ink">{move.title}</b>
                          <span className="text-[13px] text-muted">{move.detail}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {tab === "script" ? (
                  <div className="p-5">
                    <div className="rounded-[14px] border border-line bg-gradient-to-b from-[#f8fafc] to-white p-4 text-sm leading-relaxed text-[#334155]">
                      {script}
                    </div>
                    <button
                      type="button"
                      onClick={copyScript}
                      className="cb-btn-dark mt-3.5 inline-flex rounded-xl px-5 py-3 text-sm font-bold"
                    >
                      Copy script
                    </button>
                  </div>
                ) : null}

                {tab === "why" ? (
                  <div className="p-5">
                    <p className="text-sm leading-relaxed text-muted">{whyRouteText(analysis)}</p>
                    {analysis.deadlines.length > 0 ? (
                      <ul className="mt-4 space-y-2">
                        {analysis.deadlines.map((deadline) => (
                          <li
                            key={deadline.type}
                            className="rounded-lg border border-line bg-[#f8fafc] px-3 py-2 text-sm"
                          >
                            <strong>{deadline.label}</strong> — {deadline.dueDate} (
                            {deadline.daysRemaining} days left)
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </section>

            <aside className="flex flex-col gap-4">
              <div className="cb-letter-card relative overflow-hidden rounded-[20px] p-5 after:pointer-events-none after:absolute after:-right-[30%] after:-top-1/2 after:h-[200px] after:w-[200px] after:rounded-full after:bg-[radial-gradient(circle,rgba(59,111,246,0.3),transparent_70%)]">
                <span className="mb-3 inline-block rounded-full bg-[rgba(16,185,129,0.2)] px-2.5 py-1 text-[11px] font-bold text-[#6ee7b7]">
                  Free
                </span>
                <h3 className="relative mb-2 text-xl font-extrabold tracking-tight">
                  {letterTitle(analysis)}
                </h3>
                <p className="relative text-[13px] leading-relaxed text-[#94a3b8]">
                  {canDownloadLetter
                    ? `Letter to your provider's billing office with claim details and ${code} context.`
                    : "A letter template for this route isn't available yet. Use the call script to start."}
                </p>
                {canDownloadLetter ? (
                  <div className="relative my-4 rounded-xl border border-white/10 bg-white/5 p-3.5 font-mono text-xs leading-relaxed text-[#cbd5e1]">
                    <span>Dear Billing Department,</span>
                    <br />
                    <br />
                    <span className="mb-1.5 block h-2 w-[90%] rounded bg-white/15" />
                    <span className="mb-1.5 block h-2 w-3/4 rounded bg-white/15" />
                    <span className="block h-2 w-[85%] rounded bg-white/15" />
                  </div>
                ) : (
                  <div className="relative my-4 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-[#cbd5e1]">
                    {script}
                  </div>
                )}
                <button
                  type="button"
                  onClick={canDownloadLetter ? downloadLetter : copyScript}
                  className="cb-letter-btn relative w-full rounded-xl py-3.5 text-[15px] font-bold transition hover:-translate-y-0.5"
                >
                  {canDownloadLetter ? "Download letter" : "Copy call script"}
                </button>
              </div>

              <OutcomeButtons
                caseId={analysis.caseId}
                onSaved={(message) => setToast(message)}
              />
            </aside>
          </div>
        </div>
      </div>

      <footer className="fixed bottom-0 left-0 right-0 z-40">
        <div className="grid lg:grid-cols-[240px_1fr]">
          <div className="cb-sidebar hidden border-t border-white/10 lg:block" />
          <div className="border-t border-line bg-white/95 shadow-[0_-8px_32px_rgba(12,18,34,0.08)] backdrop-blur-md">
            <div className="flex items-center gap-4 px-6 py-3.5">
              <span className="text-[13px] text-muted">
                <strong className="text-ink">{letterTitle(analysis)}</strong> · {code} ·{" "}
                {actorShort(analysis.route.actor).toLowerCase()}
              </span>
              <span className="flex-1" />
              <button
                type="button"
                onClick={canDownloadLetter ? downloadLetter : copyScript}
                className="cb-letter-btn rounded-xl px-6 py-3 text-[15px] font-bold transition"
              >
                {canDownloadLetter ? "Download letter" : "Copy call script"}
              </button>
            </div>
            <p className="border-t border-line/70 px-6 py-2 text-[10px] leading-relaxed text-muted">
              ClearBill is self-help only — not legal or medical advice. Data deleted after 24
              hours.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  warn,
  good,
  mono,
}: {
  icon: string;
  label: string;
  value: React.ReactNode;
  warn?: boolean;
  good?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(12,18,34,0.08)]">
      <div
        className={`mb-2.5 grid h-8 w-8 place-items-center rounded-[10px] text-sm ${
          warn ? "bg-amber-bg" : good ? "bg-green-bg" : "bg-accent-soft text-accent"
        }`}
      >
        {icon}
      </div>
      <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
        {label}
      </label>
      <strong
        className={`mt-1 block text-[22px] font-extrabold tracking-tight ${
          warn ? "text-amber-text" : good ? "text-green" : "text-ink"
        } ${mono ? "font-mono text-lg" : ""}`}
      >
        {value}
      </strong>
    </div>
  );
}

function GridIcon() {
  return (
    <svg
      className="h-[18px] w-[18px] text-accent-2 opacity-100"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg
      className="h-[18px] w-[18px] opacity-70"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      className="h-[18px] w-[18px] opacity-70"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}
