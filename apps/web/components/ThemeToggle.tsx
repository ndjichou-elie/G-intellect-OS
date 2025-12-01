"use client";
import { useTheme } from "next-themes";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <button aria-label="Toggle theme" onClick={() => setTheme(isDark ? "light" : "dark")} className="rounded-full border px-3 py-1 text-sm">
      {isDark ? "☀ Light" : "🌙 Dark"}
    </button>
  );
}
