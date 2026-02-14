"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ChevronRight, Github } from "lucide-react";
import { Balancer } from "react-wrap-balancer";

import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative w-full pt-32 pb-32 md:pt-48 md:pb-48 bg-gradient-to-b from-[#E9E1FF] via-[#DDEBFF] to-[#FFE0F1] dark:from-[#2A2240] dark:via-[#1F2D4D] dark:to-[#3D2035]">
      <div className="container mx-auto flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl"
        >
          {/* GitHub Star Pill */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Link
              href="https://github.com/itsyogesh"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 mb-8 rounded-full bg-black/10 dark:bg-white/10 border border-black/10 dark:border-white/10 hover:bg-black/15 dark:hover:bg-white/15 transition-colors"
            >
              <Github className="h-4 w-4" />
              <span className="text-sm font-medium">Star us on GitHub</span>
            </Link>
          </motion.div>

          <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold mb-4 bg-gradient-to-r from-[#7B3FE4] to-[#A259FF] bg-clip-text text-transparent">
            Unlockd
          </h1>

          <h2 className="text-xl md:text-2xl font-semibold mb-6 text-[#7B3FE4] dark:text-[#A259FF]">
            <Balancer>Your key to seamless vesting in DOT!</Balancer>
          </h2>

          <p className="text-base md:text-lg mb-8 max-w-2xl mx-auto text-slate-600 dark:text-slate-300">
            <Balancer>
              Tired of complex interfaces and confusing schedules? Unlockd
              provides a clear, intuitive way to track your Polkadot vesting and
              claim your tokens with confidence.
            </Balancer>
          </p>

          <Button size="lg" asChild className="rounded-full">
            <Link href="/app">
              Launch App
              <ChevronRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mt-16 w-full max-w-4xl"
        >
          <div className="relative w-full rounded-xl overflow-hidden shadow-2xl">
            <img
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-UFJUruvZhBao7DFDInRWvrkZXfcbOp.png"
              alt="Unlockd Dashboard Preview"
              className="w-full h-auto"
            />
          </div>
        </motion.div>
      </div>

      {/* Gradient transition */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-b from-[#FFE0F1]/0 to-[#FDFBFF] dark:from-[#3D2035]/0 dark:to-[#100C14]"></div>
    </section>
  );
}
