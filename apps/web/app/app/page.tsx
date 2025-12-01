// apps/web/app/app/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";
import { fetchMe, type MeResponse } from "@/lib/api";

export default function AppHome() {
  const router = useRouter();
  const [user, setUser] = useState<MeResponse | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const token =
        typeof window !== "undefined"
          ? window.localStorage.getItem("access_token")
          : null;

      if (!token) {
        router.push("/auth/login");
        return;
      }

      try {
        const me = await fetchMe(token);
        setUser(me);
        setStatus("idle");
      } catch (err) {
        console.error(err);
        setError("Session invalid. Redirecting to sign in…");
        setStatus("error");
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("access_token");
        }
        setTimeout(() => router.push("/auth/login"), 1500);
      }
    }

    load();
  }, [router]);

  if (status === "loading" && !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading your workspace…</p>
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
        <h1 className="text-lg font-semibold">G-Intellect OS · App</h1>
        <div className="flex items-center gap-3 text-sm">
          {user && (
            <span className="text-gray-600">
              Signed in as{" "}
              <span className="font-medium">{user.email}</span>
            </span>
          )}
          <button
            onClick={() => {
              if (typeof window !== "undefined") {
                window.localStorage.removeItem("access_token");
              }
              router.push("/auth/login");
            }}
            className="rounded-md border px-3 py-1 text-xs hover:bg-gray-50"
          >
            Log out
          </button>
        </div>
      </header>

      <section className="p-6 space-y-4">
        {/* Welcome card */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold mb-2">Welcome</h2>
          <p className="text-sm text-gray-600">
            This dashboard connects your Next.js frontend to the FastAPI backend
            via JWT. From here we&apos;ll plug in all G-Intellect OS modules.
          </p>
        </div>

        {/* Workspaces card */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold mb-2">Workspaces</h3>
          <p className="text-xs text-gray-500 mb-3">
            Start with Files, ELie Search, and Activity. Other modules will
            be progressively wired to the AI core.
          </p>

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {/* Files */}
            <Link
              href={"/app/files" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">Files</div>
              <p className="text-xs text-gray-500">
                Upload CSV/text data and connect it to AI workflows.
              </p>
            </Link>

            {/* Activity */}
            <Link
              href={"/app/activity" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">Activity</div>
              <p className="text-xs text-gray-500">
                See recent uploads, workflow runs, and search actions.
              </p>
            </Link>

            {/* 🔍 ELie Search */}
            <Link
              href={"/app/elie" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">ELie · Search</div>
              <p className="text-xs text-gray-500">
                Intelligent search engine over your G-Intellect knowledge.
              </p>
            </Link>

            {/* Chat */}
            <Link
              href={"/app/chat" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">Chat</div>
              <p className="text-xs text-gray-500">
                Conversational interface with the AI core.
              </p>
            </Link>

            {/* AI Workflows */}
            <Link
              href={"/app/workflows" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">AI Workflows</div>
              <p className="text-xs text-gray-500">
                Orchestrate multi-step analysis pipelines.
              </p>
            </Link>

            {/* Knowledge */}
            <Link
              href={"/app/knowledge" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">Knowledge</div>
              <p className="text-xs text-gray-500">
                Curated knowledge base & domain ontologies.
              </p>
            </Link>

            {/* Creator Studio */}
            <Link
              href={"/app/creator" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">Creator Studio</div>
              <p className="text-xs text-gray-500">
                Content & report generation hub.
              </p>
            </Link>

            {/* System Logs */}
            <Link
              href={"/app/logs" as Route}
              className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50 flex flex-col justify-between"
            >
              <div className="font-semibold mb-1">System Logs</div>
              <p className="text-xs text-gray-500">
                Internal diagnostics and AI decisions.
              </p>
            </Link>

            {/* ⭐ Medical Lab (beta) */}
            <Link
           href={"/medical" as Route}
                className="flex flex-col rounded-lg border px-4 py-3 hover:bg-slate-50"
>
              <span className="text-sm font-medium">Medical Lab (beta)</span>
               <span className="mt-1 text-xs text-gray-500">
              Advanced medical research & educational case simulations.
           </span>
          </Link>

          </div>
        </div>
      </section>
    </main>
  );
}
