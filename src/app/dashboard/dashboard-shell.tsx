"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import { logoutAction } from "@/app/actions/auth";
import {
  BoxIcon,
  ChartIcon,
  CloseIcon,
  CrownIcon,
  HomeIcon,
  LinkIcon,
  LogoutIcon,
  MenuIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  exact?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Visão Geral", icon: HomeIcon, exact: true },
  { href: "/dashboard/produtos", label: "Meus Produtos", icon: BoxIcon },
  { href: "/dashboard/vendas", label: "Vendas", icon: ChartIcon },
  { href: "/dashboard/mercado-pago", label: "Integração Mercado Pago", icon: LinkIcon },
  { href: "/dashboard/plano", label: "Meu Plano", icon: CrownIcon },
];

function DashboardNav({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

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
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className={active ? "text-indigo-600" : "text-slate-400"} />
            {item.label}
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
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600"
          >
            <Icon className="text-slate-400" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({
  children,
  userSlot,
  badgeSlot,
}: {
  children: ReactNode;
  userSlot: ReactNode;
  badgeSlot: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo href="/dashboard" />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Fechar menu"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="mx-4 mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3">{userSlot}</div>

      <Suspense fallback={<DashboardNavFallback />}>
        <DashboardNav onNavigate={() => setOpen(false)} />
      </Suspense>

      <form action={logoutAction} className="border-t border-slate-200 p-3">
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-700"
        >
          <LogoutIcon className="text-slate-400" />
          Sair
        </button>
      </form>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-1">
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-slate-200 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Fechar menu"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl">{sidebar}</aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Abrir menu"
          >
            <MenuIcon />
          </button>
          <Logo href="/dashboard" />
          <div>{badgeSlot}</div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
