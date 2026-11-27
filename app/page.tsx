import Link from "next/link";
import { BrandLogo } from "@/components/Brand";
import { Disclaimer } from "@/components/Disclaimer";
import { UploadForm } from "@/components/UploadForm";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-bg">
      <div className="mesh" />
      <div className="grid-bg" />

      <main className="relative z-[1] mx-auto max-w-[1200px] px-6 pb-16 pt-7">
        <header className="mb-12 flex items-center justify-between">
          <BrandLogo />
          <nav className="flex gap-1 rounded-full border border-line bg-white/70 p-1.5 backdrop-blur-md">
            <span className="cb-nav-pill-active rounded-full px-[18px] py-2 text-[13px] font-semibold">
              Upload
            </span>
            <Link
              href="/analyze/demo"
              className="rounded-full px-[18px] py-2 text-[13px] font-semibold text-muted transition hover:text-ink"
            >
              Claim desk
            </Link>
          </nav>
        </header>

        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <div className="badge-dot mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-accent backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-green" />
              Rules-first · AI-assisted
            </div>

            <h1 className="mb-4 text-[clamp(36px,5vw,52px)] font-extrabold leading-[1.05] tracking-tight text-ink">
              Your EOB,
              <br />
              <em className="headline-gradient not-italic">translated into a plan.</em>
            </h1>

            <p className="mb-7 max-w-[480px] text-lg leading-relaxed text-muted">
              Upload your denial. We decode CARC codes, route you to the correct fix, and hand
              you the script — resubmit, dispute, or appeal.
            </p>

            <div className="mb-8 flex flex-wrap gap-7">
              {[
                { value: "Rules-first", label: "Router never calls an LLM" },
                { value: "12 cases", label: "Synthetic routing eval suite" },
                { value: "Scripts", label: "Letters & next steps included" },
              ].map((stat) => (
                <div key={stat.label}>
                  <strong className="block text-[26px] font-extrabold tracking-tight text-ink">
                    {stat.value}
                  </strong>
                  <span className="text-xs font-medium text-muted">{stat.label}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/analyze/demo"
                className="cb-btn-primary rounded-[14px] px-7 py-3.5 text-[15px] font-bold transition"
              >
                Try live sample case
              </Link>
              <Link
                href="/analyze/demo"
                className="cb-btn-ghost rounded-[14px] px-7 py-3.5 text-[15px] font-bold backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white"
              >
                See claim desk →
              </Link>
            </div>
          </div>

          <UploadForm />
        </div>

        <p className="mt-10 text-center text-xs text-muted lg:text-left">
          We don&apos;t store your document by default (24h TTL). Not legal or medical advice.
        </p>
      </main>
      <Disclaimer />
    </div>
  );
}
