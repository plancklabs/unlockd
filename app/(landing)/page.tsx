"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useInView } from "framer-motion";
import {
  Eye,
  MousePointerClick,
  Bell,
  LayoutDashboard,
  KeyRound,
  BarChart3,
  History,
  Wallet,
  SearchCheck,
  Gift,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { HeroSection } from "@/components/sections/hero";
import { FeatureCard } from "@/components/sections/feature-card";
import { FeatureRow } from "@/components/sections/feature-row";
import { StepCard } from "@/components/sections/step-card";
import { FAQ } from "@/components/sections/faq";

export default function LandingPage() {
  const problemRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const howItWorksRef = useRef<HTMLDivElement>(null);
  const faqRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  const problemInView = useInView(problemRef, { once: true, amount: 0.3 });
  const featuresInView = useInView(featuresRef, { once: true, amount: 0.3 });
  const howItWorksInView = useInView(howItWorksRef, {
    once: true,
    amount: 0.3,
  });
  const faqInView = useInView(faqRef, { once: true, amount: 0.3 });
  const ctaInView = useInView(ctaRef, { once: true, amount: 0.5 });

  return (
    <div className="flex flex-col items-center">
      <HeroSection />

      {/* Why Unlockd Section */}
      <section
        id="why-unlockd"
        className="container py-20 md:py-28"
        ref={problemRef}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={problemInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Simplify Your Polkadot Vesting Journey
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard
            icon={<Eye className="h-6 w-6" />}
            title="Clarity at a Glance"
            description="Instantly visualize your vesting schedule, see what's claimable, and track your progress—all in one clean dashboard."
            delay={0.1}
            inView={problemInView}
          />

          <FeatureCard
            icon={<MousePointerClick className="h-6 w-6" />}
            title="Effortless Claims"
            description="No more navigating complex extrinsics. Claim your vested DOT with a simple, secure click when you're ready."
            delay={0.2}
            inView={problemInView}
          />

          <FeatureCard
            icon={<Bell className="h-6 w-6" />}
            title="Stay Informed"
            description="Understand your vesting timeline, from start to finish, and know exactly when your tokens unlock."
            delay={0.3}
            inView={problemInView}
          />
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="container py-20 md:py-28"
        ref={featuresRef}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={featuresInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Unlockd&apos;s Core Features
          </h2>
        </motion.div>

        <div className="flex flex-col gap-16">
          <FeatureRow
            icon={<LayoutDashboard className="h-8 w-8" />}
            title="Real-time Dashboard"
            description="A comprehensive overview of your total vested amount, currently claimable tokens, unvested balance, and progress, all updated in real-time."
            imageUrl="/data-dashboard.png"
            imageAlt="Real-time vesting dashboard"
            inView={featuresInView}
            delay={0.1}
            reversed={false}
          />

          <FeatureRow
            icon={<KeyRound className="h-8 w-8" />}
            title="Simplified Claiming Process"
            description="A straightforward button to claim your available vested DOT directly to your connected wallet."
            imageUrl="/placeholder.svg?key=77zsr"
            imageAlt="Simplified claiming process"
            inView={featuresInView}
            delay={0.2}
            reversed={true}
          />

          <FeatureRow
            icon={<BarChart3 className="h-8 w-8" />}
            title="Detailed Vesting Schedule"
            description="Visualize your entire vesting period with key dates, per-block rates, and total duration clearly displayed."
            imageUrl="/placeholder.svg?key=0rcql"
            imageAlt="Detailed vesting schedule"
            inView={featuresInView}
            delay={0.3}
            reversed={false}
          />

          <FeatureRow
            icon={<History className="h-8 w-8" />}
            title="Transaction History (Planned)"
            description="Keep track of all your past vesting claims, including dates and amounts."
            imageUrl="/placeholder.svg?key=vcnmz"
            imageAlt="Transaction history"
            inView={featuresInView}
            delay={0.4}
            reversed={true}
          />
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="container py-20 md:py-28"
        ref={howItWorksRef}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={howItWorksInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Get Started in Three Simple Steps
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StepCard
            step={1}
            icon={<Wallet className="h-8 w-8" />}
            title="Connect Your Wallet"
            description="Securely link your preferred Polkadot wallet in seconds. Unlockd supports popular extensions."
            inView={howItWorksInView}
            delay={0.1}
          />

          <StepCard
            step={2}
            icon={<SearchCheck className="h-8 w-8" />}
            title="View Your Vesting"
            description="Unlockd automatically fetches and displays your active vesting schedules and current status."
            inView={howItWorksInView}
            delay={0.2}
          />

          <StepCard
            step={3}
            icon={<Gift className="h-8 w-8" />}
            title="Claim Your DOT"
            description="When tokens are claimable, unlock them with a click. It's that simple."
            inView={howItWorksInView}
            delay={0.3}
          />
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="container py-20 md:py-28" ref={faqRef}>
        <FAQ inView={faqInView} />
      </section>

      {/* CTA Section */}
      <section className="container py-20 md:py-28" ref={ctaRef}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={ctaInView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.5 }}
          className="bg-gradient-to-r from-[#A259FF]/10 to-[#6023D0]/10 dark:from-[#A259FF]/20 dark:to-[#6023D0]/20 rounded-2xl p-8 md:p-16 text-center"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Take Control of Your Vested DOT?
          </h2>
          <p className="text-lg mb-8 max-w-2xl mx-auto">
            Experience the easiest way to manage your Polkadot vesting. Launch
            Unlockd now.
          </p>
          <Button size="lg" asChild className="rounded-full">
            <Link href="/app">
              Launch Unlockd App
              <ChevronRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </motion.div>
      </section>
    </div>
  );
}
