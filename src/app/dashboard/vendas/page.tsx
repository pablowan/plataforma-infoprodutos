import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, PageHeader, PageSkeleton } from "@/components/ui/dashboard";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatBRL,
  formatDate,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";
import type { OrderStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Vendas" };

const STATUS_STYLES: Record<OrderStatus, string> = {
  APPROVED: "bg-emerald-50 text-emerald-700",
  PENDING: "bg-amber-50 text-amber-700",
  REJECTED: "bg-red-50 text-red-700",
  REFUNDED: "bg-slate-100 text-slate-600",
};

export default function SalesPage() {
  return (
    <>
      <PageHeader title="Vendas" description="Histórico de pedidos dos seus produtos." />
      <Suspense fallback={<PageSkeleton rows={4} />}>
        <SalesTable />
      </Suspense>
    </>
  );
}

async function SalesTable() {
  const user = await getCurrentProducer();
  const orders = await prisma.order.findMany({
    where: { producerId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { product: { select: { title: true } } },
  });

  if (orders.length === 0) {
    return (
      <Card className="px-6 py-16 text-center">
        <p className="font-semibold text-slate-900">Nenhuma venda registrada</p>
        <p className="mt-1 text-sm text-slate-500">
          Assim que um comprador finalizar o checkout, o pedido aparecerá aqui.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Data</th>
              <th className="px-5 py-3">Produto</th>
              <th className="px-5 py-3">Comprador</th>
              <th className="px-5 py-3">Método</th>
              <th className="px-5 py-3 text-right">Valor</th>
              <th className="px-5 py-3 text-right">Taxa</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-slate-50/60">
                <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(order.createdAt)}</td>
                <td className="px-5 py-3 font-medium text-slate-900">{order.product.title}</td>
                <td className="px-5 py-3">
                  <p className="text-slate-900">{order.buyerName}</p>
                  <p className="text-xs text-slate-500">{order.buyerEmail}</p>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-900">
                  {formatBRL(order.amount)}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-slate-600">
                  {formatBRL(order.platformFeeAmount)}
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[order.status]}`}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
