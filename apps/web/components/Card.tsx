import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function Card({ children, className }:{ children: ReactNode, className?: string}) {
  return (
    <div className={cn("rounded-xl border bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900", className)}>
      {children}
    </div>
  );
}
