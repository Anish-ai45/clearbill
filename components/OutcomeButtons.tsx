"use client";

import { useState } from "react";
import type { UserAction } from "@/server/store/outcomes";

const ACTIONS: { id: UserAction; label: string }[] = [
  { id: "call_provider", label: "I'll call my provider" },
  { id: "file_appeal", label: "I'll file an appeal" },
  { id: "pay", label: "I'll pay if correct" },
  { id: "unsure", label: "Not sure yet" },
];

export function OutcomeButtons({
  caseId,
  onSaved,
}: {
  caseId: string;
  onSaved: (message: string) => void;
}) {
  const [selected, setSelected] = useState<UserAction | null>(null);
  const [saving, setSaving] = useState(false);

  async function record(userAction: UserAction) {
    if (saving || selected) return;
    setSaving(true);
    try {
      const response = await fetch("/api/outcomes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId, userAction, outcome: "pending" }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Save failed");

      setSelected(userAction);
      onSaved("Thanks — we recorded your next step.");
    } catch (error) {
      onSaved(
        error instanceof Error ? error.message : "Could not save your response",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-[20px] border border-line bg-white p-5 shadow-[0_8px_24px_rgba(12,18,34,0.05)]">
      <h3 className="mb-1 text-sm font-bold text-ink">What will you do next?</h3>
      <p className="mb-3 text-xs text-muted">
        {selected
          ? "Saved. Thanks for helping us learn which routes work."
          : "Helps us learn which routes work. Optional — no account needed."}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {ACTIONS.map((action) => {
          const isSelected = selected === action.id;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => record(action.id)}
              disabled={saving || (selected !== null && !isSelected)}
              aria-pressed={isSelected}
              className={`rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line bg-[#f8fafc] text-ink hover:border-accent hover:bg-accent-soft"
              }`}
            >
              {isSelected ? "✓ " : ""}
              {action.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
