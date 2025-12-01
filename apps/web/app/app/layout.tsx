import TopNav from "@/components/TopNav";
import SideNav from "@/components/SideNav";
import { ReactNode } from "react";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <TopNav />
      <div className="container grid grid-cols-1 gap-6 py-6 md:grid-cols-[14rem_1fr]">
        <SideNav />
        <section>{children}</section>
      </div>
    </div>
  );
}
