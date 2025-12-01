import Link from "next/link";
export default function SideNav() {
  return (
    <aside className="w-56 shrink-0 border-r px-3 py-4">
      <div className="text-xs uppercase text-gray-500 dark:text-gray-400">Spaces</div>
      <ul className="mt-2 grid gap-2 text-sm">
        <li><Link href="/app">My Sessions</Link></li>
        <li><Link href="/app/chat">Research Lab</Link></li>
        <li><Link href="/app/workflows">Automation Hub</Link></li>
        <li><Link href="/app/creator">Creator Studio</Link></li>
      </ul>
    </aside>
  );
}
