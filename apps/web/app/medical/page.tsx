// apps/web/app/app/medical/page.tsx
"use client";

import MedicalSimulationPanel from "@/app/medical/MedicalSimulationPanel";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";

import {
  fetchMe,
  type MeResponse,
  medicalSearch,
  analyzeMedicalCase,
  type MedicalSearchResponse,
  type MedicalCaseAnalysis,
  type MedicalCaseInput,
} from "@/lib/api";

type Tab = "research" | "case";

export default function MedicalLabPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [me, setMe] = useState<MeResponse | null>(null);
  const [token, setToken] = useState<string>("");
  const [loadingUser, setLoadingUser] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<Tab>("research");

  // Research state
  const [researchQuery, setResearchQuery] = useState("");
  const [researchMaxResults, setResearchMaxResults] = useState(5);
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [researchResult, setResearchResult] =
    useState<MedicalSearchResponse | null>(null);

  // Case simulation state
  const [caseInput, setCaseInput] = useState<MedicalCaseInput>({
    chief_complaint: "",
  });
  const [caseLoading, setCaseLoading] = useState(false);
  const [caseError, setCaseError] = useState<string | null>(null);
  const [caseResult, setCaseResult] =
    useState<MedicalCaseAnalysis | null>(null);

  // ---------- Auth / Me ----------

  useEffect(() => {
    async function load() {
      const stored =
        typeof window !== "undefined"
          ? window.localStorage.getItem("access_token")
          : null;

      if (!stored) {
        router.push("/auth/login" as Route);
        return;
      }

      setToken(stored);

      try {
        const meResp = await fetchMe(stored);
        setMe(meResp);
        setLoadingUser(false);
      } catch (err) {
        console.error(err);
        setUserError("Session invalid. Redirecting to sign in…");
        setLoadingUser(false);
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("access_token");
        }
        setTimeout(() => router.push("/auth/login" as Route), 1500);
      }
    }

    load();
  }, [router]);

  // ---------- Read pre-fill from query params ----------

  useEffect(() => {
    const mode = searchParams.get("mode");
    const query = searchParams.get("query");
    const chief = searchParams.get("chief");

    if (mode === "case") {
      setActiveTab("case");
    } else if (mode === "research") {
      setActiveTab("research");
    }

    if (query) {
      setResearchQuery(query);
    }

    if (chief) {
      setCaseInput((prev) => ({
        ...prev,
        chief_complaint: chief,
      }));
    }
  }, [searchParams]);

  // ---------- Handlers ----------

  async function handleResearchSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const q = researchQuery.trim();
    if (!q) return;

    setResearchLoading(true);
    setResearchError(null);

    try {
      const res = await medicalSearch(q, researchMaxResults, token);
      setResearchResult(res);
    } catch (err: any) {
      console.error(err);
      setResearchError(err.message ?? "Medical research failed.");
    } finally {
      setResearchLoading(false);
    }
  }

  async function handleCaseSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;

    if (!caseInput.chief_complaint?.trim()) {
      setCaseError("Chief complaint is required.");
      return;
    }

    setCaseLoading(true);
    setCaseError(null);

    try {
      const res = await analyzeMedicalCase(caseInput, token);
      setCaseResult(res);
    } catch (err: any) {
      console.error(err);
      setCaseError(err.message ?? "Case analysis failed.");
    } finally {
      setCaseLoading(false);
    }
  }

  // ---------- Loading / error ----------

  if (loadingUser && !me) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm text-gray-500">Loading Medical Lab…</p>
      </main>
    );
  }

  if (userError && !me) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm text-red-600">{userError}</p>
      </main>
    );
  }

  // ---------- Main UI ----------

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <div className="flex items-center gap-3">
          <Link
            href={"/app" as Route}
            className="text-xs text-gray-500 hover:underline"
          >
            ← Back to dashboard
          </Link>
          <div>
            <h1 className="text-lg font-semibold">Medical Lab (beta)</h1>
            <p className="text-[11px] text-gray-500">
              Advanced medical research & educational case simulations. Not
              medical advice.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-600">
          {me && <span>{me.email}</span>}
        </div>
      </header>

      <section className="p-6 max-w-6xl mx-auto space-y-6">
        {/* Tabs */}
        <div className="flex gap-2 mb-2">
          <button
            onClick={() => setActiveTab("research")}
            className={`px-3 py-1.5 text-xs rounded-full border ${
              activeTab === "research"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-700 hover:bg-slate-50"
            }`}
          >
            Medical research
          </button>
          <button
            onClick={() => setActiveTab("case")}
            className={`px-3 py-1.5 text-xs rounded-full border ${
              activeTab === "case"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-700 hover:bg-slate-50"
            }`}
          >
            Case simulation
          </button>
        </div>

        {/* Research panel */}
        {activeTab === "research" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold mb-2">
                Medical research (educational only)
              </h2>
              <p className="text-[11px] text-gray-500 mb-3">
                Summarises peer-reviewed knowledge and guidelines. No treatment
                or dosage recommendations.
              </p>

              <form onSubmit={handleResearchSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Topic / question
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={3}
                    value={researchQuery}
                    onChange={(e) => setResearchQuery(e.target.value)}
                    placeholder="e.g. randomized trials of metformin for weight loss, systematic review of aspirin in secondary prevention of myocardial infarction…"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-[11px] text-gray-600">
                    Max articles:
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    className="w-16 rounded-md border px-2 py-1 text-xs bg-slate-50 focus:bg-white outline-none"
                    value={researchMaxResults}
                    onChange={(e) =>
                      setResearchMaxResults(
                        Math.max(1, Math.min(10, Number(e.target.value) || 1))
                      )
                    }
                  />
                </div>

                <button
                  type="submit"
                  disabled={researchLoading || !researchQuery.trim()}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {researchLoading ? "Searching…" : "Run research"}
                </button>

                {researchError && (
                  <p className="text-[11px] text-red-600 mt-1">
                    {researchError}
                  </p>
                )}
              </form>

              <p className="mt-4 text-[10px] text-gray-400">
                ⚠️ For research & education only. Not a clinical decision tool.
                Always rely on local guidelines and specialists.
              </p>
            </div>

            <div className="rounded-xl border bg-white p-4 shadow-sm text-xs">
              {researchLoading && (
                <p className="text-gray-500">Running medical search…</p>
              )}
              {!researchLoading && !researchResult && (
                <p className="text-gray-500">
                  Run a query on the left. Results will appear here.
                </p>
              )}
              {researchResult && (
                <div className="space-y-2">
                  <p className="text-[11px] text-gray-500">
                    Topic:{" "}
                    <span className="font-mono">
                      &quot;{researchResult.query}&quot;
                    </span>
                  </p>

                  {researchResult.articles.length === 0 &&
                    researchResult.raw_text && (
                      <pre className="whitespace-pre-wrap text-[11px] text-gray-700 bg-slate-50 rounded-md p-2 max-h-[340px] overflow-auto">
                        {researchResult.raw_text}
                      </pre>
                    )}

                  {researchResult.articles.length > 0 && (
                    <div className="space-y-2 max-h-[360px] overflow-auto pr-1">
                      {researchResult.articles.map((a, idx) => (
                        <div
                          key={idx}
                          className="border rounded-md p-2 bg-slate-50"
                        >
                          <p className="font-semibold text-xs">
                            {idx + 1}. {a.title}{" "}
                            {a.level_of_evidence && (
                              <span className="text-[10px] text-gray-500">
                                [{a.level_of_evidence}]
                              </span>
                            )}
                          </p>
                          {a.source && (
                            <p className="text-[10px] text-gray-500">
                              Source: {a.source}
                            </p>
                          )}
                          {a.summary && (
                            <p className="mt-1 text-[11px] text-gray-700">
                              {a.summary}
                            </p>
                          )}
                          {a.link && (
                            <p className="mt-1 text-[10px]">
                              <a
                                href={a.link}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:underline break-all"
                              >
                                {a.link}
                              </a>
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Case panel */}
        {activeTab === "case" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold mb-2">
                Educational case simulation
              </h2>
              <p className="text-[11px] text-gray-500 mb-3">
                High-level clinical reasoning helper. No diagnosis, no treatment
                recommendations.
              </p>

              <form onSubmit={handleCaseSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Chief complaint (required)
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={2}
                    value={caseInput.chief_complaint || ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        chief_complaint: e.target.value,
                      }))
                    }
                    placeholder="e.g. 65-year-old male with chest pain radiating to the left arm for 2 hours…"
                  />
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-[11px] text-gray-600 mb-1">
                      Age
                    </label>
                    <input
                      type="number"
                      className="w-full rounded-md border px-2 py-1 text-xs bg-slate-50 focus:bg-white outline-none"
                      value={caseInput.age ?? ""}
                      onChange={(e) =>
                        setCaseInput((prev) => ({
                          ...prev,
                          age: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        }))
                      }
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[11px] text-gray-600 mb-1">
                      Sex
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-md border px-2 py-1 text-xs bg-slate-50 focus:bg-white outline-none"
                      value={caseInput.sex ?? ""}
                      onChange={(e) =>
                        setCaseInput((prev) => ({
                          ...prev,
                          sex: e.target.value || undefined,
                        }))
                      }
                      placeholder="male / female / other"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    History
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={2}
                    value={caseInput.history ?? ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        history: e.target.value || undefined,
                      }))
                    }
                    placeholder="Comorbidities, risk factors, prior episodes…"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Medications
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={2}
                    value={caseInput.medications ?? ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        medications: e.target.value || undefined,
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Allergies
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border px-2 py-1 text-xs bg-slate-50 focus:bg-white outline-none"
                    value={caseInput.allergies ?? ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        allergies: e.target.value || undefined,
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Vitals
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={2}
                    value={caseInput.vitals ?? ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        vitals: e.target.value || undefined,
                      }))
                    }
                    placeholder="BP, HR, RR, SpO2, temperature…"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Labs
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={2}
                    value={caseInput.labs ?? ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        labs: e.target.value || undefined,
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Imaging
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={2}
                    value={caseInput.imaging ?? ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        imaging: e.target.value || undefined,
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-600 mb-1">
                    Context
                  </label>
                  <textarea
                    className="w-full rounded-md border px-2 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    rows={2}
                    value={caseInput.context ?? ""}
                    onChange={(e) =>
                      setCaseInput((prev) => ({
                        ...prev,
                        context: e.target.value || undefined,
                      }))
                    }
                    placeholder="ED / ICU / primary care, resource setting, etc."
                  />
                </div>

                <button
                  type="submit"
                  disabled={caseLoading || !caseInput.chief_complaint?.trim()}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {caseLoading ? "Analyzing case…" : "Run simulation"}
                </button>

                {caseError && (
                  <p className="text-[11px] text-red-600 mt-1">{caseError}</p>
                )}

                <p className="mt-3 text-[10px] text-gray-400">
                  ⚠️ Educational only. Not a diagnostic or treatment tool.
                </p>
              </form>
            </div>

            <div className="rounded-xl border bg-white p-4 shadow-sm text-xs max-h-[580px] overflow-auto">
              {!caseResult && !caseLoading && (
                <p className="text-gray-500">
                  Fill the case details on the left and run the simulation.
                  Results will appear here.
                </p>
              )}
              {caseLoading && (
                <p className="text-gray-500">Analyzing case…</p>
              )}
              {caseResult && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold">
                    🧪 Educational case simulation (not medical advice)
                  </p>

                  {caseResult.explanation && (
                    <div>
                      <p className="font-semibold text-xs mb-1">Explanation</p>
                      <p className="text-[11px] whitespace-pre-wrap">
                        {caseResult.explanation}
                      </p>
                    </div>
                  )}

                  {caseResult.possible_pathways?.length > 0 && (
                    <div>
                      <p className="font-semibold text-xs mb-1">
                        Possible pathways (high-level)
                      </p>
                      <ul className="list-disc ml-4 text-[11px]">
                        {caseResult.possible_pathways.map((p, idx) => (
                          <li key={idx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {caseResult.red_flags?.length > 0 && (
                    <div>
                      <p className="font-semibold text-xs mb-1">Red flags</p>
                      <ul className="list-disc ml-4 text-[11px]">
                        {caseResult.red_flags.map((r, idx) => (
                          <li key={idx}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {caseResult.suggested_research_terms?.length > 0 && (
                    <div>
                      <p className="font-semibold text-xs mb-1">
                        Suggested research terms
                      </p>
                      <p className="text-[11px]">
                        {caseResult.suggested_research_terms.join(", ")}
                      </p>
                    </div>
                  )}

                  {/* 3D engine placeholder */}
                  <MedicalSimulationPanel
                    simulationScript={caseResult.simulation_script}
                  />

                  {caseResult.disclaimer && (
                    <p className="text-[10px] text-gray-400 mt-2">
                      {caseResult.disclaimer}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
