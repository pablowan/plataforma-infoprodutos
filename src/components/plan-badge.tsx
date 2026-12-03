import type { PlanType } from "@prisma/client";
import { Crown } from "lucide-react";

export function PlanBadge({
  planType,
  variant = "light",
}: {
  planType: PlanType;
  variant?: "light" | "dark";
}) {
  if (planType === "PRO") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-500 ring-1 ring-inset ring-emerald-500/30">
        <Crown size={12} strokeWidth={2.3} />
        Plano PRO
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        variant === "dark"
          ? "bg-slate-800 text-slate-300 ring-slate-700"
          : "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      Plano FREE
    </span>
  );
}
