import type { OrderStatus } from "@prisma/client";
import { Banknote, Percent, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageHeader, PageSkeleton } from "@/components/ui/dashboard";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatBRL,
  formatDate,
  toNumber,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";

export const metadata: Metadata = { title: "Vendas" };

const STATUS_STYLES: Record<OrderStatus, string> = {
  APPROVED: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  PENDING: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  REJECTED: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  REFUNDED: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
};

type StatusFilter = "all" | "approved" | "pending";

export default function SalesPage({ searchParams }: PageProps<"/dashboard/vendas">) {
  return (
    <>
      <PageHeader
        title="Relatório de Vendas"
        description="Acompanhe seu faturamento bruto, taxas da plataforma retidas via split e valor líquido."
      />
      <Suspense fallback={<PageSkeleton rows={4} />}>
        <SalesContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SalesContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, query] = await Promise.all([getCurrentProducer(), searchParams]);

  const rawFilter = typeof query.status === "string" ? query.status.toLowerCase() : "all";
  const filter: StatusFilter =
    rawFilter === "approved" || rawFilter === "pending" ? rawFilter : "all";

  const statusWhere =
    filter === "approved"
      ? { status: "APPROVED" as const }
      : filter === "pending"
        ? { status: "PENDING" as const }
        : {};

  const [approvedAgg, totalCount, approvedCount, pendingCount, orders] = await Promise.all([
    prisma.order.aggregate({
      where: { producerId: user.id, status: "APPROVED" },
      _sum: { amount: true, platformFeeAmount: true },
    }),
    prisma.order.count({ where: { producerId: user.id } }),
    prisma.order.count({ where: { producerId: user.id, status: "APPROVED" } }),
    prisma.order.count({ where: { producerId: user.id, status: "PENDING" } }),
    prisma.order.findMany({
      where: { producerId: user.id, ...statusWhere },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { product: { select: { title: true } } },
    }),
  ]);

  const grossRevenue = toNumber(approvedAgg._sum.amount);
  const platformFees = toNumber(approvedAgg._sum.platformFeeAmount);
  const netRevenue = Math.max(0, grossRevenue - platformFees);

  const summaryCards = [
    {
      label: "Faturamento Bruto",
      value: formatBRL(grossRevenue),
      hint: `${approvedCount} venda(s) aprovada(s)`,
      icon: Banknote,
      accent: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/70",
      valueColor: "text-slate-900",
    },
    {
      label: "Taxas da Plataforma Retidas",
      value: formatBRL(platformFees),
      hint:
        user.planType === "PRO"
          ? "Plano PRO: 0% de taxa nas novas vendas"
          : "Split automático do Plano FREE (2,99% + R$ 1,00)",
      icon: Percent,
      accent: "bg-amber-50 text-amber-600 ring-1 ring-amber-200/70",
      valueColor: "text-slate-900",
    },
    {
      label: "Líquido do Produtor",
      value: formatBRL(netRevenue),
      hint: "Antes das tarifas do gateway (Mercado Pago)",
      icon: Wallet,
      accent: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70",
      valueColor: "text-emerald-600",
    },
  ];

  const tabs: Array<{ id: StatusFilter; label: string; count: number; href: string }> = [
    { id: "all", label: "Todas", count: totalCount, href: "/dashboard/vendas" },
    {
      id: "approved",
      label: "Aprovadas",
      count: approvedCount,
      href: "/dashboard/vendas?status=approved",
    },
    {
      id: "pending",
      label: "Pendentes",
      count: pendingCount,
      href: "/dashboard/vendas?status=pending",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cards financeiros */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p
                    className={`font-display text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${card.valueColor}`}
                  >
                    {card.value}
                  </p>
                </div>
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${card.accent}`}>
                  <Icon size={20} />
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">{card.hint}</p>
            </Card>
          );
        })}
      </div>

      {/* Filtros por status */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                  active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Tabela completa */}
      {orders.length === 0 ? (
        <Card className="px-6 py-16 text-center">
          <p className="font-display font-bold text-slate-900">
            Nenhuma venda encontrada neste filtro
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Assim que um comprador finalizar o checkout, os detalhes financeiros aparecerão aqui.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Data</th>
                  <th className="px-5 py-3.5">Produto</th>
                  <th className="px-5 py-3.5">Comprador</th>
                  <th className="px-5 py-3.5">Método</th>
                  <th className="px-5 py-3.5 text-right">Valor Bruto</th>
                  <th className="px-5 py-3.5 text-right">Taxa Plataforma</th>
                  <th className="px-5 py-3.5 text-right">Valor Líquido</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {orders.map((order) => {
                  const gross = toNumber(order.amount);
                  const fee = toNumber(order.platformFeeAmount);
                  const net = Math.max(0, gross - fee);

                  return (
                    <tr key={order.id} className="transition hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs tabular-nums text-slate-500">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {order.product.title}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{order.buyerName}</p>
                        <p className="text-xs text-slate-500">{order.buyerEmail}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums text-slate-900">
                        {formatBRL(gross)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right tabular-nums text-slate-500">
                        {formatBRL(fee)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold tabular-nums text-emerald-600">
                        {formatBRL(net)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[order.status]}`}
                        >
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
