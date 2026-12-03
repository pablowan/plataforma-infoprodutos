import type { OrderStatus } from "@prisma/client";
import { ArrowUpRight, CheckCircle2, Package, Plus, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, Notice, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatBRL,
  formatDate,
  toNumber,
} from "@/lib/format";
import { PLAN_DETAILS } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";

export const metadata: Metadata = { title: "Visão Geral" };

const STATUS_STYLES: Record<OrderStatus, string> = {
  APPROVED: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  PENDING: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  REJECTED: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  REFUNDED: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
};

export default function DashboardOverviewPage() {
  return (
    <>
      <PageHeader
        title="Visão Geral"
        description="Acompanhe seu faturamento, vendas aprovadas e produtos ativos em tempo real."
        actions={
          <Link href="/dashboard/produtos/novo" className={buttonStyles.primary}>
            <Plus size={16} strokeWidth={2.3} />
            Novo produto
          </Link>
        }
      />
      <Suspense fallback={<PageSkeleton rows={3} />}>
        <OverviewContent />
      </Suspense>
    </>
  );
}

async function OverviewContent() {
  const user = await getCurrentProducer();

  const [approvedAgg, activeProducts, recentOrders] = await Promise.all([
    prisma.order.aggregate({
      where: { producerId: user.id, status: "APPROVED" },
      _sum: { amount: true, platformFeeAmount: true },
      _count: { _all: true },
    }),
    prisma.product.count({ where: { producerId: user.id, active: true } }),
    prisma.order.findMany({
      where: { producerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { product: { select: { title: true } } },
    }),
  ]);

  const totalSold = toNumber(approvedAgg._sum.amount);
  const totalFees = toNumber(approvedAgg._sum.platformFeeAmount);

  const metrics = [
    {
      label: "Total Vendido",
      value: formatBRL(totalSold),
      hint: `Líquido estimado: ${formatBRL(Math.max(0, totalSold - totalFees))}`,
      icon: TrendingUp,
      accent: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100",
      highlight: true,
    },
    {
      label: "Vendas Aprovadas",
      value: approvedAgg._count._all.toLocaleString("pt-BR"),
      hint: "Pagamentos confirmados com acesso liberado",
      icon: CheckCircle2,
      accent: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/70",
      highlight: false,
    },
    {
      label: "Produtos Ativos",
      value: activeProducts.toLocaleString("pt-BR"),
      hint:
        user.planType === "FREE"
          ? `Limite do ${PLAN_DETAILS.FREE.label}: ${PLAN_DETAILS.FREE.productLimit} produtos`
          : "Produtos ilimitados no Plano PRO",
      icon: Package,
      accent: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/70",
      highlight: false,
    },
  ];

  return (
    <div className="space-y-8">
      {!user.isMercadoPagoConnected ? (
        <Notice
          tone="warning"
          title="Conecte sua conta do Mercado Pago para começar a vender"
          action={
            <Link href="/dashboard/integracoes" className={buttonStyles.primary}>
              Conectar agora
            </Link>
          }
        >
          Sem a integração OAuth (ou Conta Demo em modo teste), seus links de checkout ficam
          temporariamente indisponíveis.
        </Notice>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="p-5 transition hover:border-slate-300/90">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {metric.label}
                  </p>
                  <p
                    className={`font-display text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${
                      metric.highlight ? "text-emerald-600" : "text-slate-900"
                    }`}
                  >
                    {metric.value}
                  </p>
                </div>
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${metric.accent}`}>
                  <Icon size={20} />
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">{metric.hint}</p>
            </Card>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">Últimas vendas</h2>
          <Link
            href="/dashboard/vendas"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Ver relatório completo
            <ArrowUpRight size={14} />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">Nenhuma venda registrada ainda</p>
            <p className="mt-1 text-xs text-slate-500">
              Compartilhe o link de checkout dos seus produtos para começar a receber.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recentOrders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-sm transition hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{order.product.title}</p>
                  <p className="text-xs text-slate-500">
                    {order.buyerName} · {PAYMENT_METHOD_LABELS[order.paymentMethod]} ·{" "}
                    {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[order.status]}`}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                  <span className="font-display font-bold tabular-nums text-slate-900">
                    {formatBRL(order.amount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
