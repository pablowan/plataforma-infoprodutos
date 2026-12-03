import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BoxIcon, ChartIcon, CheckIcon } from "@/components/icons";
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

export default function DashboardOverviewPage() {
  return (
    <>
      <PageHeader
        title="Visão Geral"
        description="Acompanhe o desempenho das suas vendas e produtos."
        actions={
          <Link href="/dashboard/produtos/novo" className={buttonStyles.primary}>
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
      take: 5,
      include: { product: { select: { title: true } } },
    }),
  ]);

  const totalSold = toNumber(approvedAgg._sum.amount);
  const totalFees = toNumber(approvedAgg._sum.platformFeeAmount);

  const metrics = [
    {
      label: "Total Vendido",
      value: formatBRL(totalSold),
      hint: `Líquido estimado: ${formatBRL(totalSold - totalFees)}`,
      icon: ChartIcon,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Vendas Aprovadas",
      value: approvedAgg._count._all.toLocaleString("pt-BR"),
      hint: "Pagamentos confirmados",
      icon: CheckIcon,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Produtos Ativos",
      value: activeProducts.toLocaleString("pt-BR"),
      hint:
        user.planType === "FREE"
          ? `Limite do ${PLAN_DETAILS.FREE.label}: ${PLAN_DETAILS.FREE.productLimit} produtos`
          : "Produtos ilimitados no Plano PRO",
      icon: BoxIcon,
      accent: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-8">
      {!user.isMercadoPagoConnected ? (
        <Notice
          tone="warning"
          title="Conecte sua conta do Mercado Pago"
          action={
            <Link href="/dashboard/mercado-pago" className={buttonStyles.primary}>
              Conectar agora
            </Link>
          }
        >
          Sem a integração você ainda não consegue receber pagamentos via Pix e cartão. A conexão
          leva menos de um minuto.
        </Notice>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-500">{metric.label}</p>
                  <p className="text-2xl font-semibold tracking-tight text-slate-900">{metric.value}</p>
                </div>
                <span className={`grid size-10 place-items-center rounded-xl ${metric.accent}`}>
                  <Icon />
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">{metric.hint}</p>
            </Card>
          );
        })}
      </div>

      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Últimas vendas</h2>
          <Link href="/dashboard/vendas" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            Ver todas
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            Nenhuma venda ainda. Compartilhe o link de checkout dos seus produtos para começar.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recentOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{order.product.title}</p>
                  <p className="text-xs text-slate-500">
                    {order.buyerName} · {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900">{formatBRL(order.amount)}</p>
                  <p className="text-xs text-slate-500">{ORDER_STATUS_LABELS[order.status]}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
