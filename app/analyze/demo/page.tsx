"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ProcessingOverlay } from "@/components/ProcessingOverlay";

export default function DemoAnalyzePage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function runDemo() {
      const formData = new FormData();
      formData.append("demo", "true");

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        caseId?: string;
        error?: string;
      };

      if (cancelled) return;

      if (!response.ok || !payload.caseId) {
        router.replace("/");
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 900));
      router.replace(`/analyze/${payload.caseId}`);
    }

    runDemo();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="relative min-h-screen">
      <div className="mesh" />
      <ProcessingOverlay show message="Loading sample case…" />
      <div className="relative z-[1] flex min-h-screen items-center justify-center px-4">
        <p className="text-sm text-[var(--muted)]">
          Preparing demo case…{" "}
          <Link href="/" className="text-[var(--accent)] hover:underline">
            Cancel
          </Link>
        </p>
      </div>
    </div>
  );
}
