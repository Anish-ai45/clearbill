"use client";

export function ProcessingOverlay({ show, message }: { show: boolean; message?: string }) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[200] grid place-items-center bg-[rgba(12,18,34,0.6)] backdrop-blur-sm">
      <div className="rounded-3xl bg-white px-12 py-10 text-center shadow-[0_24px_64px_rgba(0,0,0,0.2)]">
        <div className="proc-spinner mx-auto mb-5 h-12 w-12 rounded-full border-[3px] border-line border-t-accent" />
        <strong className="text-ink">{message ?? "Reading your EOB…"}</strong>
        <p className="mt-2 text-sm text-muted">Extracting codes · Running rules</p>
      </div>
    </div>
  );
}
