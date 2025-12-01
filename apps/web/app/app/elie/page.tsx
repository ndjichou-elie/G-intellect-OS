// apps/web/app/app/elie/page.tsx
"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import {
  fetchMe,
  searchElie,
  type MeResponse,
  type SearchResponse,
  type SearchHit,
} from "@/lib/api";

// One tab in ELie (query + results + errors)
type ElieTab = {
  id: string;
  label: string;
  queryInput: string;
  lastQuery: string;
  result: SearchResponse | null;
  loading: boolean;
  error: string | null;
};

function makeNewTab(id: string, label: string): ElieTab {
  return {
    id,
    label,
    queryInput: "",
    lastQuery: "",
    result: null,
    loading: false,
    error: null,
  };
}

export default function ElieSearchPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [token, setToken] = useState<string>("");

  // Multi-tab state
  const [tabs, setTabs] = useState<ElieTab[]>(() => [
    makeNewTab("tab-1", "Tab 1"),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("tab-1");

  useEffect(() => {
    const storedToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("access_token") ?? ""
        : "";

    if (!storedToken) {
      router.push("/auth/login" as Route);
      return;
    }

    setToken(storedToken);

    async function loadUser() {
      try {
        const meResp = await fetchMe(storedToken);
        setMe(meResp);
      } catch (err) {
        console.error("auth/me failed", err);
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("access_token");
        }
        router.push("/auth/login" as Route);
      }
    }

    loadUser();
  }, [router]);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (!token || !activeTab) return;

    const q = activeTab.queryInput.trim();
    if (!q) return;

    // Mark this tab as loading
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTab.id
          ? { ...tab, loading: true, error: null }
          : tab
      )
    );

    try {
      const res = await searchElie(q, token);

      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTab.id
            ? {
                ...tab,
                result: res,
                lastQuery: q,
                loading: false,
                // Tab name = top result title or query snippet
                label:
                  res.hits[0]?.title?.slice(0, 18) ||
                  q.slice(0, 18) ||
                  tab.label,
              }
            : tab
        )
      );
    } catch (err: any) {
      console.error(err);
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTab.id
            ? {
                ...tab,
                loading: false,
                error: err.message ?? "Search failed.",
              }
            : tab
        )
      );
    }
  }

  function handleQueryChange(value: string) {
    if (!activeTab) return;
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTab.id ? { ...tab, queryInput: value } : tab
      )
    );
  }

  function handleAddTab() {
    const nextIndex = tabs.length + 1;
    const newId = `tab-${nextIndex}`;
    const newTab = makeNewTab(newId, `Tab ${nextIndex}`);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newId);
  }

  function handleCloseTab(id: string) {
    setTabs((prev) => {
      if (prev.length === 1) {
        // Always keep at least one empty tab
        const fallback = makeNewTab("tab-1", "Tab 1");
        setActiveTabId(fallback.id);
        return [fallback];
      }

      const newTabs = prev.filter((t) => t.id !== id);

      if (id === activeTabId) {
        const closedIndex = prev.findIndex((t) => t.id === id);
        const nextIndex = Math.max(0, closedIndex - 1);
        setActiveTabId(newTabs[nextIndex].id);
      }

      return newTabs;
    });
  }

  // Helper: clean snippet + effective URL for each hit
  function getPresentationFromHit(hit: SearchHit): {
    cleanSnippet: string;
    url?: string;
  } {
    // Prefer explicit URL field if backend provides it
    const urlFromField = (hit as any).url as string | undefined;
    if (urlFromField) {
      return { cleanSnippet: hit.snippet, url: urlFromField };
    }

    // Fallback: try to extract URL from the snippet
    const urlRegex = /(https?:\/\/\S+)/;
    const match = hit.snippet.match(urlRegex);
    if (!match) {
      return { cleanSnippet: hit.snippet };
    }
    const url = match[1];
    const cleanSnippet = hit.snippet.replace(urlRegex, "").trim();
    return { cleanSnippet, url };
  }

  if (!activeTab) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm text-gray-500">Initializing ELie tabs…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* HEADER WITH LOGO */}
      <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <div className="flex items-center gap-3">
          <Link
            href={"/app" as Route}
            className="text-xs text-gray-500 hover:underline"
          >
            ← Back to dashboard
          </Link>
          <div className="flex items-center gap-2">
            {/* Simple inline ELie logo */}
            <div className="w-8 h-8 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-500 flex items-center justify-center text-[11px] font-bold text-white shadow-sm">
              EL
            </div>
            <div>
              <h1 className="text-lg font-semibold">ELie · Search</h1>
              <p className="text-[11px] text-gray-500">
                Intelligent search across your G-Intellect workspace and the
                web.
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {me && (
            <span className="text-gray-600 text-xs">
              {me.email}
            </span>
          )}
        </div>
      </header>

      <section className="p-6 max-w-5xl mx-auto space-y-4">
        {/* TAB BAR */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTabId(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1 rounded-t-md text-xs border-b-2 ${
                    isActive
                      ? "border-blue-600 bg-white text-blue-700"
                      : "border-transparent bg-slate-100 text-gray-600 hover:bg-slate-200"
                  }`}
                >
                  <span className="truncate max-w-[100px]">
                    {tab.label}
                  </span>
                  {tabs.length > 1 && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloseTab(tab.id);
                      }}
                      className="text-[10px] text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      ×
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleAddTab}
              className="ml-2 px-2 py-1 rounded-md border text-xs text-gray-500 hover:bg-slate-100"
            >
              +
            </button>
          </div>
        </div>

        {/* SEARCH BAR (per active tab) */}
        <form
          onSubmit={handleSearch}
          className="rounded-full border bg-white px-4 py-2 flex items-center gap-2 shadow-sm"
        >
          <span className="text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            className="flex-1 bg-transparent outline-none text-sm"
            placeholder="Ask ELie anything… (e.g. 'football info', 'Germany GDP', 'sales rep SR04')"
            value={activeTab.queryInput}
            onChange={(e) => handleQueryChange(e.target.value)}
          />
          <button
            type="submit"
            disabled={activeTab.loading}
            className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {activeTab.loading ? "Searching…" : "Search"}
          </button>
        </form>

        {activeTab.error && (
          <p className="text-sm text-red-600">{activeTab.error}</p>
        )}

        {/* RESULTS (per active tab) */}
        <div className="rounded-xl border bg-white p-6 shadow-sm min-h-[200px]">
          {!activeTab.result &&
            !activeTab.loading &&
            !activeTab.error && (
              <p className="text-sm text-gray-500">
                Start by typing a query above. ELie will search your indexed
                workspace data, and when configured, the wider web.
              </p>
            )}

          {activeTab.loading && (
            <p className="text-sm text-gray-500">Searching…</p>
          )}

          {activeTab.result && !activeTab.loading && (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">
                Showing {activeTab.result.hits.length} result
                {activeTab.result.hits.length === 1 ? "" : "s"} for{" "}
                <span className="font-mono">
                  &quot;{activeTab.lastQuery}&quot;
                </span>
              </p>

              {activeTab.result.hits.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No matches found. If you just enabled the web API key,
                  try again or use a more general keyword.
                </p>
              ) : (
                <ul className="space-y-3">
                  {activeTab.result.hits.map((hit) => {
                    const { cleanSnippet, url } = getPresentationFromHit(hit);
                    const viewerHref = url
                      ? `/app/elie/view?url=${encodeURIComponent(url)}`
                      : null;

                    return (
                      <li
                        key={hit.id}
                        className="rounded-lg border px-4 py-3 text-sm hover:bg-slate-50"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-blue-600">
                              {hit.title}
                            </span>
                            <span className="text-[10px] rounded-full bg-slate-100 px-2 py-0.5 text-gray-600">
                              {hit.source_type}
                            </span>
                          </div>
                          <span className="text-[10px] text-gray-400">
                            score {hit.score.toFixed(2)}
                          </span>
                        </div>

                        {cleanSnippet && (
                          <p className="text-xs text-gray-600 whitespace-pre-wrap">
                            {cleanSnippet}
                          </p>
                        )}

                        <div className="mt-2 flex items-center justify-between gap-3">
                          {url && (
                            <span className="text-[10px] text-gray-400 truncate max-w-[60%]">
                              {url}
                            </span>
                          )}

                          {viewerHref && (
                            <Link
                              href={viewerHref as Route}
                              className="text-[11px] text-blue-600 hover:underline"
                            >
                              Open inside ELie
                            </Link>
                          )}
                        </div>

                        {hit.tags && (
                          <p className="mt-1 text-[10px] text-gray-400">
                            Tags: {hit.tags}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
