import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckIcon } from "@/components/icons";
import { PlanBadge } from "@/components/plan-badge";
import { Card, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { formatBRL } from "@/lib/format";
import { PLAN_DETAILS } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";
import type { PlanStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Meu Plano" };

const STATUS_LABELS: Record<PlanStatus, string> = {
  ACTIVE: "Ativo",
  PAST_DUE: "Pagamento pendente",
  CANCELED: "Cancelado",
};

export default function PlanPage() {
  return (
    <>
      <PageHeader title="Meu Plano" description="Compare os planos e escolha o melhor para o seu negócio." />
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <PlanContent />
      </Suspense>
    </>
  );
}

async function PlanContent() {
  const user = await getCurrentProducer();
  const productCount = await prisma.product.count({ where: { producerId: user.id } });
  const free = PLAN_DETAILS.FREE;
  const pro = PLAN_DETAILS.PRO;

  const plans = [
    {
      key: "FREE" as const,
      title: free.label,
      price: "Grátis",
      subtitle: `${free.feePercent}% de taxa por venda (split automático)`,
      features: [
        `Até ${free.productLimit} produtos`,
        "Hospedagem de arquivos e área de membros",
        "Checkout com Pix e cartão",
      ],
    },
    {
      key: "PRO" as const,
      title: pro.label,
      price: `${formatBRL(pro.monthlyPrice)}/mês`,
      subtitle: "Taxa zero da plataforma",
      features: [
        "Produtos ilimitados",
        "0% de taxa da plataforma em todas as vendas",
        "Hospedagem de arquivos e área de membros",
        "Suporte prioritário",
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-slate-500">Plano atual</p>
          <div className="flex items-center gap-3">
            <PlanBadge planType={user.planType} />
            <span className="text-sm text-slate-600">Status: {STATUS_LABELS[user.planStatus]}</span>
          </div>
        </div>
        <p className="text-sm text-slate-600">
          Produtos cadastrados:{" "}
          <strong className="text-slate-900">
            {productCount}
            {user.planType === "FREE" ? ` / ${free.productLimit}` : ""}
          </strong>
        </p>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {plans.map((plan) => {
          const current = plan.key === user.planType;
          const highlight = plan.key === "PRO";
          return (
            <Card
              key={plan.key}
              className={`flex flex-col p-6 ${highlight ? "border-indigo-300 ring-2 ring-indigo-100" : ""}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">{plan.title}</h2>
                {current ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    Seu plano
                  </span>
                ) : null}
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">{plan.price}</p>
              <p className="mt-1 text-sm text-slate-500">{plan.subtitle}</p>
              <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-600">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-3">
                    <CheckIcon className="mt-0.5 shrink-0 text-emerald-500" width={18} height={18} />
                    {feature}
                  </li>
                ))}
              </ul>
              {plan.key === "PRO" && !current ? (
                <div className="mt-6 space-y-2">
                  <button type="button" disabled className={`${buttonStyles.primary} w-full`}>
                    Fazer upgrade para o PRO
                  </button>
                  <p className="text-center text-xs text-slate-500">
                    A assinatura via Mercado Pago será habilitada na próxima fase.
                  </p>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
