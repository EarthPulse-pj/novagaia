"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type PublicCase = {
  id: string;
  caseNumber: string;
  projectName: string;
  category: string;
  description: string | null;
  contractAddress: string | null;
  evidence: string | null;
  caseDate: string;
  status: string;
  workflowStage: string;
  publicationChecklist: Record<string, unknown> | null;
  assessmentType: "project" | "promoter" | "none";
  assessment: Record<string, unknown> | null;
};

function getText(value: unknown): string {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "Not recorded";
}

const projectRiskScoreFields: {
  name: string;
  field: string;
  max: number;
}[] = [
  { name: "Contract & Token Controls", field: "contract_token_controls", max: 20 },
  { name: "Holder Distribution", field: "holder_distribution", max: 15 },
  { name: "Liquidity & Exit Risk", field: "liquidity_exit_risk", max: 15 },
  { name: "Team & Transparency", field: "team_transparency", max: 10 },
  { name: "Website & Infrastructure", field: "website_infrastructure", max: 10 },
  { name: "Marketing & Promotion", field: "marketing_promotion", max: 10 },
  { name: "Community Behavior", field: "community_behavior", max: 10 },
  { name: "On-Chain Behavior", field: "on_chain_behavior", max: 10 },
];

const promoterRiskScoreFields: {
  name: string;
  field: string;
  max: number;
}[] = [
  { name: "Promotion History", field: "promotion_history", max: 15 },
  { name: "Project Due Diligence", field: "project_due_diligence", max: 15 },
  { name: "Misleading Claims", field: "misleading_claims", max: 15 },
  { name: "Transparency & Disclosure", field: "transparency_disclosure", max: 10 },
  { name: "Promotion Pattern", field: "promotion_pattern", max: 10 },
  { name: "Financial Incentives", field: "financial_incentives", max: 10 },
  { name: "Community Conduct", field: "community_conduct", max: 10 },
];

export default function CaseOverviewPage() {
  const [cases, setCases] = useState<PublicCase[]>([]);
  const [expandedCase, setExpandedCase] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCases() {
      try {
        const response = await fetch("/api/public/case-overview", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Unable to load published cases.");
        }

        if (active) {
          setCases(result.cases ?? []);
        }
      } catch {
        if (active) {
          setError(
            "Published cases could not be loaded. Please try again later."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadCases();

    return () => {
      active = false;
    };
  }, []);

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-cyan-300 transition hover:text-cyan-200"
        >
          <span aria-hidden="true">←</span>
          Back to NovaGaia
        </Link>

        <header className="mt-8 border-b border-slate-800 pb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
            NovaGaia Intelligence
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Public Case Overview
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-slate-300">
            Browse Operation Blacklist cases approved for public disclosure.
            Select a case number to view its available public information.
            A published case represents a reviewed report, not automatic
            proof of wrongdoing.
          </p>
        </header>

        <section className="mt-8" aria-labelledby="published-cases-heading">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2
              id="published-cases-heading"
              className="text-xl font-semibold"
            >
              Published Cases
            </h2>

            {!loading && !error && (
              <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">
                {cases.length} {cases.length === 1 ? "case" : "cases"}
              </span>
            )}
          </div>

          {loading && (
            <p className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-300">
              Loading published cases…
            </p>
          )}

          {!loading && error && (
            <div
              role="alert"
              className="rounded-xl border border-red-900 bg-red-950/40 p-5 text-red-200"
            >
              {error}
            </div>
          )}

          {!loading && !error && cases.length === 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h3 className="font-semibold text-white">
                No published cases available
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Cases will appear here when they have been published and all
                required publication checks are confirmed.
              </p>
            </div>
          )}

          {!loading && !error && cases.length > 0 && (
            <div className="space-y-3">
              {cases.map((item) => {
                const isExpanded = expandedCase === item.caseNumber;
                const panelId = `case-panel-${item.caseNumber}`;

                return (
                  <article
                    key={item.caseNumber}
                    className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() =>
                        setExpandedCase(
                          isExpanded ? null : item.caseNumber
                        )
                      }
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-800/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
                    >
                      <span>
                        <span className="block font-semibold text-cyan-300">
                          {item.caseNumber}
                        </span>
                        <span className="mt-1 block text-sm text-slate-300">
                          {item.projectName || "Project name unavailable"}
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className="shrink-0 text-xl text-slate-400"
                      >
                        {isExpanded ? "−" : "+"}
                      </span>
                    </button>

                    {isExpanded && (
                      <div
                        id={panelId}
                        className="space-y-4 border-t border-slate-800 px-5 py-5"
                      >
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Project / Token
                          </p>
                          <p className="mt-1 break-words text-slate-100">
                            {item.projectName || "Not available"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Case Description
                          </p>
                          <p className="mt-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-6 text-slate-300 whitespace-pre-wrap">
                            {item.description?.trim() || "No public description available."}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Threat Category
                          </p>
                          <p className="mt-1 break-words text-slate-100">
                            {item.category || "Not available"}
                          </p>
                        </div>

                        {item.contractAddress && (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                              Contract / Token Address
                            </p>
                            <p className="mt-1 break-all font-mono text-sm text-slate-200">
                              {item.contractAddress}
                            </p>
                          </div>
                        )}

                        {item.evidence && (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                              Submitted Evidence
                            </p>
                            <div className="mt-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-6 text-slate-300 whitespace-pre-wrap break-words">
                              {/^https?:\/\/\S+$/i.test(item.evidence.trim()) ? (
                                <a
                                  href={item.evidence.trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-cyan-400 underline hover:text-cyan-300"
                                >
                                  {item.evidence.trim()}
                                </a>
                              ) : (
                                item.evidence
                              )}
                            </div>
                          </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                              Case Created
                            </p>
                            <p className="mt-1 text-slate-200">
                              {formatDate(item.caseDate)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                              Public Status
                            </p>
                            <p className="mt-1 text-emerald-300">
                              {item.status}
                            </p>
                          </div>
                        </div>

                        {item.assessment && item.assessmentType !== "none" && (
                          <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                            <div>
                              <h3 className="text-sm font-semibold uppercase tracking-wider text-cyan-300">
                                {item.assessmentType === "promoter"
                                  ? "Promoter Risk Assessment"
                                  : "Project / Token Risk Assessment"}
                              </h3>
                              <p className="mt-1 text-xs leading-5 text-slate-400">
                                Saved assessment scores approved for public display.
                                Scores reflect the recorded assessment and are not,
                                by themselves, proof of wrongdoing.
                              </p>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="rounded-lg border border-slate-800 p-3">
                                <p className="text-xs uppercase tracking-wider text-slate-500">
                                  Overall Risk Score
                                </p>
                                <p className="mt-1 text-2xl font-bold text-white">
                                  {getText(
                                    item.assessmentType === "promoter"
                                      ? item.assessment.promoter_risk_score
                                      : item.assessment.overall_score
                                  )}
                                  <span className="ml-1 text-sm font-normal text-slate-400">
                                    /{item.assessmentType === "promoter" ? "85" : "100"}
                                  </span>
                                </p>
                              </div>

                              <div className="rounded-lg border border-slate-800 p-3">
                                <p className="text-xs uppercase tracking-wider text-slate-500">
                                  Recorded Risk Band
                                </p>
                                <p className="mt-2 font-semibold text-white">
                                  {getText(
                                    item.assessmentType === "promoter"
                                      ? item.assessment.promoter_risk_band
                                      : item.assessment.risk_band
                                  )}
                                </p>
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-3 text-sm font-semibold text-slate-200">
                                Category Score Breakdown
                              </h4>
                              <div className="space-y-2">
                                {(item.assessmentType === "promoter"
                                  ? promoterRiskScoreFields
                                  : projectRiskScoreFields
                                ).map((field) => (
                                  <div
                                    key={field.field}
                                    className="flex items-start justify-between gap-4 rounded-lg border border-slate-800 px-3 py-2"
                                  >
                                    <span className="text-sm text-slate-300">
                                      {field.name}
                                    </span>
                                    <span className="shrink-0 text-sm font-medium text-white">
                                      {getText(item.assessment?.[field.field])}
                                      <span className="text-slate-500">
                                        {" "}/ {field.max}
                                      </span>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {item.assessmentType === "promoter" && (
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                  <p className="text-xs uppercase tracking-wider text-slate-500">
                                    Evidence Confidence Score
                                  </p>
                                  <p className="mt-1 text-slate-200">
                                    {getText(item.assessment.evidence_confidence_score)}
                                    <span className="text-slate-500"> / 15</span>
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs uppercase tracking-wider text-slate-500">
                                    Evidence Confidence Level
                                  </p>
                                  <p className="mt-1 text-slate-200">
                                    {getText(item.assessment.evidence_confidence_level)}
                                  </p>
                                </div>
                                <div className="sm:col-span-2">
                                  <p className="text-xs uppercase tracking-wider text-slate-500">
                                    Evidence Strength
                                  </p>
                                  <p className="mt-1 text-slate-200">
                                    {getText(item.assessment.evidence_strength)}
                                  </p>
                                </div>
                              </div>
                            )}

                            <div className="grid gap-3 border-t border-slate-800 pt-3 sm:grid-cols-2">
                              <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">
                                  Assessment Recorded
                                </p>
                                <p className="mt-1 text-sm text-slate-300">
                                  {getText(item.assessment.assessed_at)}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">
                                  Last Assessment Update
                                </p>
                                <p className="mt-1 text-sm text-slate-300">
                                  {getText(item.assessment.updated_at)}
                                </p>
                              </div>
                            </div>
                          </section>
                        )}

                        <p className="border-t border-slate-800 pt-4 text-sm leading-6 text-slate-400">
                          This overview contains approved public listing
                          information only. It does not publish private
                          investigation records or supporting evidence.
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-10 border-t border-slate-800 pt-6 text-sm text-slate-500">
          NovaGaia Operation Blacklist · Public case information
        </footer>
      </div>
    </main>
  );
}