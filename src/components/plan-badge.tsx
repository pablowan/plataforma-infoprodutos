import type { PlanType } from "@prisma/client";
import { CrownIcon } from "@/components/icons";

export function PlanBadge({ planType }: { planType: PlanType }) {
  if (planType === "PRO") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
        <CrownIcon width={12} height={12} strokeWidth={2.2} />
        Plano PRO
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
      Plano FREE
    </span>
  );
}
