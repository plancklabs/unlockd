import type React from "react";
import { AppHeader } from "@/components/layout/app-header";
import { Footer } from "@/components/layout/footer";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppHeader />
      <div className="min-h-screen pt-6 pb-16">{children}</div>
      <Footer />
    </>
  );
}
