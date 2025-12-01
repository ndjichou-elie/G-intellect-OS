"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";

import {
  fetchMe,
  runWorkflow,
  type MeResponse,
  type WorkflowRunResponse,
} from "@/lib/api";

export default function WorkflowsPage() {
  const router = useRouter();
  const [user, setUser] = useState<MeResponse | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  const [inputText, setInputText] = useState("");
  const [mode, setMode] = useState<"analysis" | "visualization" | "prediction">(
    "analysis"
  );
  const [result, setResult] = useState<WorkflowRunResponse | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const storedToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("access_token")
        : null;

    if (!storedToken) {
      router.push("/auth/login" as Route);
      return;
    }

    const token: string = storedToken;

    async function load() {
      try {
        const me = await fetchMe(token);
        setUser(me);
        setStatus("ready");
      } catch (err) {
        console.error("auth/me failed", err);
        setError("Session invalid. Redirecting to sign in…");
        setStatus("error");
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("access_token");
        }
        setTimeout(() => router.push("/auth/login" as Route), 1500);
      }
    }

    load();
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    const storedToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("access_token")
        : null;

    if (!storedToken) {
      router.push("/auth/login" as Route);
      return;
    }

    const token: string = storedToken;

    try {
      setRunning(true);
      const res = await runWorkflow(token, {
        input_text: inputText,
        mode,
      });
      setResult(res);
    } catch (err: any) {
      console.error(err);
      setError(err.message ?? "Failed to run workflow");
    } finally {
      setRunning(false);
    }
  }

  if (status === "loading" && !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading workspace…</p>
      </main>
    );
  }

  if (status === "error" && !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-red-600">{error}</p>
      </main>
    );
  }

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
          <h1 className="text-lg font-semibold">AI Workflows</h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-600">
          {user && <span>{user.email}</span>}
        </div>
      </header>

      <section className="p-6 max-w-3xl mx-auto space-y-4">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold mb-2">
            Run a workflow (stub)
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            This is the backbone we will later connect to real models,
            datasets, and advanced logic.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                What should G-Intellect OS do?
              </label>
              <textarea
                className="w-full min-h-[120px] rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Example: Analyze my sales trends and highlight risks."
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Mode
              </label>
              <select
                className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                value={mode}
                onChange={(e) =>
                  setMode(e.target.value as "analysis" | "visualization" | "prediction")
                }
              >
                <option value="analysis">Analysis</option>
                <option value="visualization">Visualization</option>
                <option value="prediction">Prediction</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={running || !inputText.trim()}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {running ? "Running…" : "Run workflow"}
            </button>
          </form>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold mb-2">
              Result ({result.mode})
            </h3>
            <pre className="whitespace-pre-wrap text-sm text-gray-800">
              {result.result}
            </pre>
          </div>
        )}
      </section>
    </main>
  );
}
