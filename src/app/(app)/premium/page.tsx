"use client";

import { useState } from "react";
import { CheckIcon, StarIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

const PLANS = [
  {
    name: "Premium Career",
    price: "$29.99/mo",
    blurb: "For job seekers who want an edge",
    features: ["See who viewed your profile (365 days)", "InMail credits to reach hiring managers", "AI-powered resume feedback", "Applicant insights on jobs"],
  },
  {
    name: "Premium Business",
    price: "$59.99/mo",
    blurb: "For professionals growing their network",
    features: ["Everything in Career", "Company insights and page analytics", "Advanced people search filters", "Learning library access"],
  },
  {
    name: "Sales Navigator",
    price: "$99.99/mo",
    blurb: "For sales teams building pipeline",
    features: ["Lead and account lists", "Real-time sales signals", "CRM sync (simulated)", "Team seats and shared lists"],
  },
  {
    name: "Recruiter Lite",
    price: "$119.99/mo",
    blurb: "For hiring teams finding candidates",
    features: ["Candidate search filters", "InMail campaigns (simulated)", "Pipeline tracking", "Team inbox"],
  },
];

export default function PremiumPage() {
  const toast = useToast();
  const [selected, setSelected] = useState(0);
  const [started, setStarted] = useState(false);

  return (
    <main className="mx-auto max-w-[1128px] px-4 py-6">
      <div className="text-center">
        <Badge tone="gold">
          <StarIcon size={12} /> ProfBridge Premium
        </Badge>
        <h1 className="mt-3 text-3xl font-bold text-text-primary">Try Premium for $0</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-text-secondary">
          Get hired and grow faster with exclusive tools and insights. This is a simulated upgrade — no payment is
          collected and nothing is charged.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan, i) => (
          <button
            key={plan.name}
            type="button"
            onClick={() => setSelected(i)}
            aria-pressed={selected === i}
            className={`rounded-lg border bg-bg-panel px-5 py-5 text-left transition-all ${
              selected === i ? "border-accent shadow-lg ring-1 ring-accent" : "border-border-subtle hover:border-text-secondary/50"
            }`}
          >
            <p className="text-base font-bold text-text-primary">{plan.name}</p>
            <p className="mt-0.5 text-xs text-text-secondary">{plan.blurb}</p>
            <p className="mt-3 text-xl font-bold text-text-primary">
              {plan.price} <span className="text-xs font-normal text-text-muted">after trial</span>
            </p>
            <ul className="mt-3 space-y-1.5">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-1.5 text-[13px] text-text-secondary">
                  <CheckIcon size={14} className="mt-0.5 shrink-0 text-success" /> {f}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      <div className="mt-8 text-center">
        {started ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-success/10 px-4 py-2 text-sm font-semibold text-success" role="status">
            <CheckIcon size={16} /> Simulated trial started for {PLANS[selected].name} — welcome aboard!
          </p>
        ) : (
          <Button
            size="lg"
            onClick={() => {
              setStarted(true);
              toast(`Simulated ${PLANS[selected].name} trial started`);
            }}
          >
            Start free trial — {PLANS[selected].name}
          </Button>
        )}
        <p className="mt-2 text-xs text-text-muted">Simulated checkout. Cancel anytime. No card required.</p>
      </div>
    </main>
  );
}
