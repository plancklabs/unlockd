import type React from "react";
import { LandingHeader } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <LandingHeader />
      <main>{children}</main>
      <Footer />
    </>
  );
}
