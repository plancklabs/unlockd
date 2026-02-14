"use client";

import { motion } from "framer-motion";
import { Balancer } from "react-wrap-balancer";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface FAQSectionProps {
  inView: boolean;
}

export function FAQ({ inView }: FAQSectionProps) {
  const faqs = [
    {
      question: "What is vesting in Polkadot?",
      answer:
        "Vesting in Polkadot refers to the gradual release of DOT tokens over a predetermined period. This mechanism is often used for team allocations, grants, and other token distributions to ensure long-term commitment.",
    },
    {
      question: "How do I connect my wallet to Unlockd?",
      answer:
        "Unlockd supports popular Polkadot wallets like Polkadot.js and Talisman. Simply click 'Launch App', then 'Connect Wallet', and select your preferred wallet from the options provided.",
    },
    {
      question: "Is Unlockd secure?",
      answer:
        "Yes, Unlockd prioritizes security. We never store your private keys, and all interactions with the Polkadot blockchain happen directly through your connected wallet. Our code is also open-source and audited.",
    },
    {
      question: "Are there any fees for using Unlockd?",
      answer:
        "Unlockd is free to use. You only pay the standard network transaction fees when claiming your vested tokens, which go directly to the Polkadot network, not to us.",
    },
    {
      question: "What if I have multiple vesting schedules?",
      answer:
        "Unlockd automatically detects and displays all vesting schedules associated with your connected wallet address, allowing you to track and manage them individually.",
    },
  ];

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          Frequently Asked Questions
        </h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          <Balancer>
            Find answers to common questions about Unlockd and Polkadot vesting.
          </Balancer>
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="max-w-3xl mx-auto"
      >
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, index) => (
            <AccordionItem key={index} value={`item-${index}`}>
              <AccordionTrigger className="text-left">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </>
  );
}
