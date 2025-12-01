// apps/web/app/app/admin/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import {
  fetchMe,
  fetchAdminUsers,
  fetchAllActivity,
  type MeResponse,
  type AdminUser,
  type ActivityItem,
} from "@/lib/api";

export default function AdminPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [status, setStatus] = useState<
    "loading" | "ready" | "error" | "forbidden"
  >("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const token =
        typeof window !== "undefined"
          ? window.localStorage.getItem("access_token") ?? ""
          : "";

      if (!token) {
        router.push("/auth/login" as Route);
        return;
      }

      // 1) Check current user
      let meResp: MeResponse;
      try {
        meResp = await fetchMe(token);
        setMe(meResp);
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

      if (meResp.role !== "admin") {
        setStatus("forbidden");
        return;
      }

      // 2) Load all users and all activity (admin only)
      try {
        const [usersList, activityList] = await Promise.all([
          fetchAdminUsers(token),
          fetchAllActivity(token),
        ]);
        setUsers(usersList);
        setActivity(activityList);
        setStatus("ready");
      } catch (err) {
        console.error("admin load failed", err);
        setError("Failed to load admin data.");
        setStatus("error");
      }
    }

    load();
  }, [router]);

  if (status === "loading" && !me) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading admin dashboard…</p>
      </main>
    );
  }

  if (status === "forbidden") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="rounded-xl border bg-white p-6 shadow-sm text-center">
          <p className="text-sm font-semibold text-red-600 mb-2">
            You are not authorized to view this page.
          </p>
          <button
            onClick={() => router.push("/app" as Route)}
            className="mt-2 rounded-md border px-4 py-2 text-xs hover:bg-gray-50"
          >
            Back to app
          </button>
        </div>
      </main>
    );
  }

  if (status === "error" && !me) {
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
          <h1 className="text-lg font-semibold">Admin Panel</h1>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {me && (
            <span className="text-gray-600 text-xs">
              {me.email} · <span className="font-medium">{me.role}</span>
            </span>
          )}
        </div>
      </header>

      <section className="p-6 grid gap-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.8fr)]">
        {/* Users card */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold mb-3">Users</h2>
          {users.length === 0 ? (
            <p className="text-sm text-gray-500">No users found.</p>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    ID
                  </th>
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    Email
                  </th>
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    Role
                  </th>
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    Active
                  </th>
                  <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="py-2 px-3 text-xs text-gray-600">{u.id}</td>
                    <td className="py-2 px-3 text-xs text-gray-800">
                      {u.email}
                    </td>
                    <td className="py-2 px-3 text-xs text-gray-700">
                      {u.role}
                    </td>
                    <td className="py-2 px-3 text-xs">
                      {u.is_active ? (
                        <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-medium text-green-700">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-xs text-gray-500">
                      {new Date(u.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Activity card */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold mb-3">All activity</h2>

          {activity.length === 0 ? (
            <p className="text-sm text-gray-500">
              No activity recorded yet. Upload files or run workflows to see
              entries here.
            </p>
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                      When
                    </th>
                    <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                      Actor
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
                  {activity.map((item) => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="py-2 px-3 text-xs text-gray-600">
                        {new Date(item.created_at).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-xs text-gray-700">
                        {item.actor_email
                          ? `${item.actor_email} (#${item.actor_id})`
                          : `User #${item.actor_id}`}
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
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
