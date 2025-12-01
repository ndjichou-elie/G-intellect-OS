// apps/web/app/app/elie/view/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { fetchMe, type MeResponse } from "@/lib/api";

export default function ElieViewerPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [me, setMe] = useState<MeResponse | null>(null);
  const [tokenChecked, setTokenChecked] = useState(false);

  const encodedUrl = searchParams.get("url");
  const decodedUrl = encodedUrl ? decodeURIComponent(encodedUrl) : null;

  useEffect(() => {
    const storedToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("access_token") ?? ""
        : "";

    if (!storedToken) {
      setTokenChecked(true); // ✅ ensure we don't stay "stuck" on loading
      router.push("/auth/login" as Route);
      return;
    }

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
        return;
      } finally {
        setTokenChecked(true);
      }
    }

    loadUser();
  }, [router]);

  if (!tokenChecked) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm text-gray-500">Loading ELie viewer…</p>
      </main>
    );
  }

  if (!decodedUrl) {
    return (
      <main className="min-h-screen bg-slate-50">
        <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
          <div className="flex items-center gap-3">
            <Link
              href={"/app/elie" as Route}
              className="text-xs text-gray-500 hover:underline"
            >
              ← Back to ELie search
            </Link>
            <h1 className="text-lg font-semibold">ELie · Viewer</h1>
          </div>
        </header>

        <section className="p-6 max-w-3xl mx-auto">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-red-600">
              No URL provided. Go back to ELie search and open a result again.
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <div className="flex items-center gap-3">
          <Link
            href={"/app/elie" as Route}
            className="text-xs text-gray-500 hover:underline"
          >
            ← Back to ELie search
          </Link>
          <div>
            <h1 className="text-lg font-semibold">ELie · Viewer</h1>
            <p className="text-[11px] text-gray-500">
              ELie tries to show the page inside G-Intellect. If it&apos;s
              blocked or blank, use the &quot;Open in new tab&quot; button.
            </p>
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

      <section className="p-6 max-w-6xl mx-auto h-[calc(100vh-80px)]">
        <div className="flex flex-col h-full gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-gray-500 truncate max-w-[70%]">
              {decodedUrl}
            </span>
            <a
              href={decodedUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-blue-600 hover:underline"
            >
              Open in new tab
            </a>
          </div>

          <div className="flex-1 rounded-xl border overflow-hidden bg-white">
            <iframe
              src={decodedUrl}
              title="ELie web content"
              className="w-full h-full"
            />
          </div>

          <p className="text-[11px] text-gray-400 text-right">
            Note: Some sites (like Google, YouTube, banks) may refuse to load
            inside an app. In that case, use &quot;Open in new tab&quot; above.
          </p>
        </div>
      </section>
    </main>
  );
}
