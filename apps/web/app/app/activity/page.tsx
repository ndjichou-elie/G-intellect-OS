"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import {
  fetchMe,
  fetchMyActivity,
  type MeResponse,
  type ActivityItem,
} from "@/lib/api";

export default function ActivityPage() {
  const router = useRouter();
  const [user, setUser] = useState<MeResponse | null>(null);
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("access_token")
        : null;

    if (!storedToken) {
      router.push("/auth/login" as Route);
      return;
    }

    async function load(activeToken: string) {
      // 1) Check session
      try {
        const me = await fetchMe(activeToken);
        setUser(me);
      } catch (err) {
        console.error("auth/me failed", err);
        setError("Session invalid. Redirecting to sign in…");
        setStatus("error");
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("access_token");
        }
        setTimeout(() => router.push("/auth/login" as Route), 1500);
        return;
      }

      // 2) Load activity
      try {
        const list = await fetchMyActivity(activeToken);
        setItems(list);
        setStatus("ready");
      } catch (err) {
        console.error("activity list failed", err);
        setError("Could not load activity. Please refresh.");
        setStatus("error");
      }
    }

    load(storedToken);
  }, [router]);

  if (status === "loading" && !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading activity…</p>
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
          <h1 className="text-lg font-semibold">Activity</h1>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {user && (
            <span className="text-gray-600 text-xs">
              {user.email}
            </span>
          )}
        </div>
      </header>

      <section className="p-6">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold mb-3">Your recent activity</h2>

          {status === "error" && error && (
            <p className="mb-3 text-sm text-red-600">{error}</p>
          )}

          {items.length === 0 ? (
            <p className="text-sm text-gray-500">
              No activity yet. Upload a file or run a workflow to see entries
              here.
            </p>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    When
                  </th>
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    Action
                  </th>
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    Target
                  </th>
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    Summary
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="py-2 px-3 text-xs text-gray-600">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-xs text-gray-800">
                      {item.action}
                    </td>
                    <td className="py-2 px-3 text-xs text-gray-500">
                      {item.target_type ?? "—"}{" "}
                      {item.target_id != null ? `#${item.target_id}` : ""}
                    </td>
                    <td className="py-2 px-3 text-xs text-gray-500">
                      {item.summary ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </main>
  );
}
