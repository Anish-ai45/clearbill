"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ProcessingOverlay } from "@/components/ProcessingOverlay";
import { friendlyAnalyzeError } from "@/frontend/lib/errors";

export function UploadForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (demo: boolean) => {
      setError(null);

      if (!demo && !file) {
        setError("Choose a PDF or image, or try the sample case.");
        return;
      }

      setLoading(true);
      try {
        const formData = new FormData();
        formData.append("demo", demo ? "true" : "false");

        if (!demo && file) {
          formData.append("file", file);
        }

        const response = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
        });

        const payload = (await response.json()) as {
          caseId?: string;
          error?: string;
        };

        if (!response.ok || !payload.caseId) {
          throw new Error(payload.error ?? "Upload failed");
        }

        await new Promise((resolve) => setTimeout(resolve, 900));
        router.push(`/analyze/${payload.caseId}`);
      } catch (err) {
        setError(friendlyAnalyzeError(err instanceof Error ? err.message : "Upload failed"));
        setLoading(false);
      }
    },
    [file, router],
  );

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  }

  return (
    <>
      <ProcessingOverlay show={loading} />
      <div className="hero-card cb-hero-card rounded-3xl p-7">
        <div className="mb-5 flex gap-1.5">
          <div className="step-bar on h-1 flex-1 overflow-hidden rounded-full bg-accent-soft" />
          <div className="h-1 flex-1 rounded-full bg-line" />
          <div className="h-1 flex-1 rounded-full bg-line" />
        </div>

        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`cb-drop-zone grid min-h-[220px] cursor-pointer place-items-center rounded-[20px] px-6 py-6 text-center transition-all duration-200 ${
            dragging ? "cb-drag scale-[1.01]" : ""
          }`}
        >
          <div>
            <div className="mx-auto mb-3.5 grid h-16 w-16 place-items-center rounded-[18px] bg-white text-accent shadow-[0_8px_24px_rgba(59,111,246,0.15)]">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
              </svg>
            </div>
            <strong className="block text-lg font-bold text-ink">
              {file ? file.name : "Drop your EOB or denial"}
            </strong>
            <span className="mt-1.5 block text-sm text-muted">
              PDF, PNG, JPG · Max 10MB · Deleted in 24h
            </span>
          </div>
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>

        {error ? (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        ) : null}

        <button
          type="button"
          disabled={loading}
          onClick={() => submit(false)}
          className="cb-btn-primary mt-4 w-full rounded-[14px] py-4 text-base font-bold transition disabled:opacity-60"
        >
          {loading ? "Analyzing…" : "Analyze my EOB"}
        </button>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {[
            { title: "Explain", body: "Cited plain English" },
            { title: "Route", body: "Provider · payer · you" },
            { title: "Act", body: "Script + letter" },
          ].map((chip) => (
            <div
              key={chip.title}
              className="rounded-[14px] border border-line bg-white p-3 text-[11px] text-muted transition hover:-translate-y-0.5 hover:border-accent"
            >
              <b className="mb-0.5 block text-[13px] text-ink">{chip.title}</b>
              {chip.body}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => submit(true)}
          disabled={loading}
          className="cb-sidebar mt-5 w-full cursor-pointer rounded-[14px] p-3.5 text-left text-[11px] text-[#94a3b8] transition hover:scale-[1.02] disabled:opacity-60"
        >
          <div className="mb-2 flex items-center gap-2">
            <span className="cb-pill-warn rounded-full px-2 py-0.5 text-[10px] font-bold">
              CO-4
            </span>
            <span className="text-xs font-bold text-white">
              Provider must resubmit — not appeal
            </span>
          </div>
          Preview what your report looks like →
        </button>
      </div>
    </>
  );
}
