import type { ReactNode } from "react";
import { Suspense } from "react";
import { PlanBadge } from "@/components/plan-badge";
import { getCurrentProducer } from "@/lib/session";
import { DashboardShell } from "./dashboard-shell";

async function SidebarUser() {
  const user = await getCurrentProducer();
  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
        {initials || "?"}
      </span>
      <div className="min-w-0 space-y-1">
        <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
        <PlanBadge planType={user.planType} />
      </div>
    </div>
  );
}

async function HeaderBadge() {
  const user = await getCurrentProducer();
  return <PlanBadge planType={user.planType} />;
}

function UserSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <span className="size-10 animate-pulse rounded-full bg-slate-200" />
      <div className="flex-1 space-y-2">
        <span className="block h-3 w-28 animate-pulse rounded bg-slate-200" />
        <span className="block h-4 w-16 animate-pulse rounded-full bg-slate-200" />
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell
      userSlot={
        <Suspense fallback={<UserSkeleton />}>
          <SidebarUser />
        </Suspense>
      }
      badgeSlot={
        <Suspense fallback={<span className="block h-5 w-20 animate-pulse rounded-full bg-slate-200" />}>
          <HeaderBadge />
        </Suspense>
      }
    >
      {children}
    </DashboardShell>
  );
}
