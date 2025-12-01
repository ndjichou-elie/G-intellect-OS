"use client";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function TopNav() {
  return (
    <div className="sticky top-0 z-40 border-b bg-white/70 dark:bg-gray-900/70 backdrop-blur">
      <div className="container flex h-14 items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="logo" className="h-7 w-7" />
          <Link href="/" className="font-semibold">G-Intellect OS</Link>
          <nav className="ml-6 hidden gap-5 text-sm md:flex">
            <Link href="/app">Home</Link>
            <Link href="/app/chat">Chat</Link>
            <Link href="/app/knowledge">Knowledge</Link>
            <Link href="/app/workflows">Workflows</Link>
            <Link href="/app/creator">Creator</Link>
            <Link href="/app/logs">Logs</Link>
            <Link href="/app/admin">Admin</Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/(auth)/login" className="rounded-md border px-3 py-1 text-sm">Login</Link>
        </div>
      </div>
    </div>
  );
}
