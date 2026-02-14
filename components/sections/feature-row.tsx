"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

interface FeatureRowProps {
  icon: ReactNode;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  inView: boolean;
  delay: number;
  reversed: boolean;
}

export function FeatureRow({
  icon,
  title,
  description,
  imageUrl,
  imageAlt,
  inView,
  delay,
  reversed,
}: FeatureRowProps) {
  return (
    <div
      className={`flex flex-col ${reversed ? "md:flex-row-reverse" : "md:flex-row"} gap-8 md:gap-12 items-center`}
    >
      <motion.div
        className="flex-1"
        initial={{ opacity: 0, x: reversed ? 20 : -20 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.6, delay }}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            {icon}
          </div>
          <h3 className="text-2xl font-bold">{title}</h3>
        </div>
        <p className="text-muted-foreground text-lg">{description}</p>
      </motion.div>

      <motion.div
        className="flex-1"
        initial={{ opacity: 0, x: reversed ? -20 : 20 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.6, delay: delay + 0.1 }}
      >
        <div className="rounded-xl overflow-hidden shadow-card dark:shadow-card-dark">
          <img
            src={imageUrl || "/placeholder.svg"}
            alt={imageAlt}
            className="w-full h-auto"
          />
        </div>
      </motion.div>
    </div>
  );
}
