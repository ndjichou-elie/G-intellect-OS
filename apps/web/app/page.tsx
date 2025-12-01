import TopNav from "@/components/TopNav";
import Card from "@/components/Card";
import Link from "next/link";
import type { Route } from "next";

export default function Landing() {
  return (
    <main>
      <TopNav />
      <section className="container grid gap-10 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            The Autonomous AI That Thinks, Works & Explains Itself.
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
            Research. Create. Automate. Govern.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href={"/auth/login" as Route}
              className="rounded-md bg-blue-600 px-5 py-2.5 text-white"
            >
              Sign In
            </Link>
            <Link
              href={"/app" as Route}
              className="rounded-md border px-5 py-2.5"
            >
              Open App
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card>
            <h3 className="font-semibold">Deep Research</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Multi-source analysis with citations.
            </p>
          </Card>
          <Card>
            <h3 className="font-semibold">Workflows</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Automation with clear steps.
            </p>
          </Card>
          <Card>
            <h3 className="font-semibold">Safe & Trusted</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Governance controls and logs.
            </p>
          </Card>
        </div>
      </section>
    </main>
  );
}
