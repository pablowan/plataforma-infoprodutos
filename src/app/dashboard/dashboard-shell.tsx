"use client";

import {
  Crown,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Package,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "@/components/logo";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Visão Geral", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/produtos", label: "Meus Produtos", icon: Package },
  { href: "/dashboard/vendas", label: "Vendas", icon: TrendingUp },
  { href: "/dashboard/integracoes", label: "Integração Mercado Pago", icon: Link2 },
  { href: "/dashboard/plano", label: "Meu Plano", icon: Crown },
];

function DashboardNav({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const isActive = (item: NavItem) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <nav className="flex-1 space-y-1 px-3" aria-label="Navegação do painel">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-inset ring-emerald-500/25"
                : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
            }`}
          >
            <Icon
              size={18}
              strokeWidth={active ? 2.1 : 1.8}
              className={active ? "text-emerald-400" : "text-slate-500 group-hover:text-slate-200"}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function DashboardNavFallback() {
  return (
    <nav className="flex-1 space-y-1 px-3" aria-label="Navegação do painel">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400"
          >
            <Icon size={18} className="text-slate-500" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({
  children,
  userSlot,
  planCardSlot,
  badgeSlot,
}: {
  children: ReactNode;
  userSlot: ReactNode;
  planCardSlot: ReactNode;
  badgeSlot: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-100">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <Logo href="/dashboard" light />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Fechar menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Producer profile */}
      <div className="px-4 py-4">{userSlot}</div>

      {/* Nav links */}
      <Suspense fallback={<DashboardNavFallback />}>
        <DashboardNav onNavigate={() => setOpen(false)} />
      </Suspense>

      {/* Bottom Plan Card + Logout */}
      <div className="mt-auto space-y-3 border-t border-slate-800/80 p-4">
        {planCardSlot}
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400"
          >
            <LogOut size={17} />
            Sair da conta
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-1 bg-[#F8FAFC]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-800 lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Fechar menu"
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">{sidebar}</aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-xl p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Abrir menu"
          >
            <Menu size={20} />
          </button>
          <Logo href="/dashboard" />
          <div>{badgeSlot}</div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
