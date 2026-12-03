import { ArrowUpRight, Crown } from "lucide-react";
import Link from "next/link";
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
    <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-400 ring-1 ring-emerald-500/30">
        {initials || "?"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{user.name}</p>
        <p className="truncate text-[11px] text-slate-400">{user.email}</p>
      </div>
    </div>
  );
}

async function SidebarPlanCard() {
  const user = await getCurrentProducer();
  const isPro = user.planType === "PRO" && user.planStatus === "ACTIVE";

  if (isPro) {
    return (
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
        <div className="flex items-center justify-between">
          <PlanBadge planType="PRO" variant="dark" />
          <Crown size={15} className="text-emerald-400" />
        </div>
        <p className="mt-2 text-xs text-slate-300">
          Taxa 0% da plataforma ativa e produtos ilimitados.
        </p>
        <Link
          href="/dashboard/plano"
          className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
        >
          Gerenciar assinatura
          <ArrowUpRight size={13} />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
      <div className="flex items-center justify-between">
        <PlanBadge planType="FREE" variant="dark" />
        <span className="text-[11px] font-medium text-slate-400">2,99% + R$ 1</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">
        Zere a taxa da plataforma e libere produtos ilimitados.
      </p>
      <Link
        href="/dashboard/plano"
        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-600"
      >
        <Crown size={13} />
        Fazer Upgrade PRO
      </Link>
    </div>
  );
}

async function HeaderBadge() {
  const user = await getCurrentProducer();
  return <PlanBadge planType={user.planType} />;
}

function UserSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
      <span className="size-9 animate-pulse rounded-full bg-slate-800" />
      <div className="flex-1 space-y-2">
        <span className="block h-3 w-28 animate-pulse rounded bg-slate-800" />
        <span className="block h-2.5 w-36 animate-pulse rounded bg-slate-800" />
      </div>
    </div>
  );
}

function PlanCardSkeleton() {
  return <div className="h-28 animate-pulse rounded-2xl bg-slate-800/70" />;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell
      userSlot={
        <Suspense fallback={<UserSkeleton />}>
          <SidebarUser />
        </Suspense>
      }
      planCardSlot={
        <Suspense fallback={<PlanCardSkeleton />}>
          <SidebarPlanCard />
        </Suspense>
      }
      badgeSlot={
        <Suspense
          fallback={<span className="block h-5 w-20 animate-pulse rounded-full bg-slate-200" />}
        >
          <HeaderBadge />
        </Suspense>
      }
    >
      {children}
    </DashboardShell>
  );
}
