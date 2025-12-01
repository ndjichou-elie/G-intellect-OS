"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import {
  fetchMe,
  fetchFiles,
  uploadFile,
  runWorkflow,
  type MeResponse,
  type FileRecord,
  type WorkflowRunResponse,
} from "@/lib/api";

export default function FilesPage() {
  const router = useRouter();
  const [user, setUser] = useState<MeResponse | null>(null);
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  const [token, setToken] = useState<string | null>(null);

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Workflow state
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [workflowResult, setWorkflowResult] =
    useState<WorkflowRunResponse | null>(null);
  const [workflowError, setWorkflowError] = useState<string | null>(null);

  useEffect(() => {
    const storedToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("access_token")
        : null;

    if (!storedToken) {
      router.push("/auth/login" as Route);
      return;
    }

    setToken(storedToken);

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

      // 2) Load files
      try {
        const list = await fetchFiles(activeToken);
        setFiles(list);
        setStatus("ready");
      } catch (err) {
        console.error("files/list failed", err);
        setError("Could not load files. Please refresh and try again.");
        setStatus("error");
      }
    }

    load(storedToken);
  }, [router]);

  async function handleUpload() {
    if (!selectedFile || !token) return;

    setUploading(true);
    setError(null);

    try {
      const record = await uploadFile(selectedFile, token);
      // Prepend new file
      setFiles((prev) => [record, ...prev]);
      setSelectedFile(null);
    } catch (err) {
      console.error("upload failed", err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRunWorkflow(record: FileRecord) {
    if (!token) return;

    setWorkflowLoading(true);
    setWorkflowError(null);
    setWorkflowResult(null);

    try {
      const result = await runWorkflow(record.id, token);
      setWorkflowResult(result);
    } catch (err) {
      console.error("workflow run failed", err);
      setWorkflowError("Workflow failed. Please try again.");
    } finally {
      setWorkflowLoading(false);
    }
  }

  if (status === "loading" && !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading files…</p>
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
          <h1 className="text-lg font-semibold">Files workspace</h1>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {user && (
            <span className="text-gray-600 text-xs">
              {user.email}
            </span>
          )}
        </div>
      </header>

      <section className="p-6 space-y-6">
        {/* Upload card */}
        <div className="rounded-xl border bg-white p-6 shadow-sm flex flex-col gap-3">
          <h2 className="text-base font-semibold">Upload a file</h2>
          <p className="text-xs text-gray-500">
            Start with CSV/text. Later this will support Excel, PDFs and more.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              className="text-xs"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedFile(file);
              }}
            />
            <button
              type="button"
              disabled={!selectedFile || uploading}
              onClick={handleUpload}
              className="rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {uploading ? "Uploading..." : "Upload"}
            </button>
            {selectedFile && (
              <span className="text-xs text-gray-600">
                Selected: {selectedFile.name}
              </span>
            )}
          </div>
        </div>

        {/* Files + workflow result layout */}
        <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)]">
          {/* Files table */}
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold mb-3">Stored files</h2>

            {status === "error" && error && (
              <p className="mb-3 text-sm text-red-600">{error}</p>
            )}

            {files.length === 0 ? (
              <p className="text-sm text-gray-500">
                No files stored yet. Upload a file to see it here.
              </p>
            ) : (
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                      ID
                    </th>
                    <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                      Filename
                    </th>
                    <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                      Preview
                    </th>
                    <th className="py-2 px-3 text-left text-xs font-semibold text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((file) => (
                    <tr key={file.id} className="border-b last:border-0">
                      <td className="py-2 px-3 text-xs text-gray-600">
                        {file.id}
                      </td>
                      <td className="py-2 px-3 text-sm text-gray-800">
                        {file.filename}
                      </td>
                      <td className="py-2 px-3 text-xs text-gray-500">
                        {file.snippet ?? "—"}
                      </td>
                      <td className="py-2 px-3 text-xs">
                        <button
                          type="button"
                          onClick={() => handleRunWorkflow(file)}
                          disabled={workflowLoading}
                          className="rounded-md border px-3 py-1 text-[11px] hover:bg-gray-50 disabled:opacity-60"
                        >
                          {workflowLoading ? "Running…" : "Run AI workflow"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Workflow result panel */}
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold mb-3">Last workflow run</h2>

            {workflowError && (
              <p className="mb-3 text-sm text-red-600">{workflowError}</p>
            )}

            {!workflowResult && !workflowError && (
              <p className="text-sm text-gray-500">
                Select a file and click &ldquo;Run AI workflow&rdquo; to see
                results here.
              </p>
            )}

            {workflowResult && (
              <div className="space-y-3 text-sm">
                <p className="text-xs font-mono text-gray-500">
                  Workflow: {workflowResult.workflow} · file #
                  {workflowResult.file_id}
                </p>

                <div className="rounded-md bg-slate-50 border px-3 py-2">
                  <p className="text-xs font-semibold mb-1">Result</p>
                  <pre className="text-[11px] whitespace-pre-wrap">
                    {JSON.stringify(workflowResult.result, null, 2)}
                  </pre>
                </div>

                <div className="rounded-md bg-slate-50 border px-3 py-2">
                  <p className="text-xs font-semibold mb-1">Steps</p>
                  <ul className="space-y-1 text-[11px]">
                    {workflowResult.steps.map((s, idx) => (
                      <li key={idx}>
                        <span className="font-semibold">{s.step}</span> —{" "}
                        <span>{s.status}</span>
                        {s.detail ? ` · ${s.detail}` : null}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
