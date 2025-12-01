"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { login } from "@/lib/api"; // uses the object payload

export default function LoginPage() {
  const router = useRouter();

  // You can keep these defaults or set them empty ("")
  const [email, setEmail] = useState("ndjichouelie@gmail.com");
  const [password, setPassword] = useState("GODlove elie123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // ✅ send ONE object: { email, password }
      const res = await login({ email, password });

      if (typeof window !== "undefined") {
        window.localStorage.setItem("access_token", res.access_token);
      }

      router.push("/app");
    } catch (err: any) {
      console.error(err);
      setError(err.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-center mb-2">
          Sign in to G-Intellect OS
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Use the admin account you created in the API.
        </p>

        {error && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-xs text-center text-gray-400">
          Backend: <code>http://localhost:8000</code> · Frontend:{" "}
          <code>http://localhost:3000</code>
        </p>

        <p className="mt-2 text-xs text-center text-gray-400">
          <Link href="/" className="underline">
            ← Back to landing
          </Link>
        </p>
      </div>
    </main>
  );
}
