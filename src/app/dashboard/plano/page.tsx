import type { Metadata } from "next";
import type { PlanStatus } from "@prisma/client";
import { Suspense } from "react";
import { CheckIcon } from "@/components/icons";
import { PlanBadge } from "@/components/plan-badge";
import { Card, Notice, PageHeader, PageSkeleton } from "@/components/ui/dashboard";
import { FormAlert } from "@/components/ui/field";
import { formatBRL } from "@/lib/format";
import { isMercadoPagoDemoMode } from "@/lib/mercadopago";
import { PLAN_DETAILS } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";
import { CancelSubscriptionButton, SubscribeProButton } from "./plan-actions";

export const metadata: Metadata = { title: "Meu Plano" };

const STATUS_LABELS: Record<PlanStatus, string> = {
  ACTIVE: "Ativo",
  PAST_DUE: "Pagamento pendente",
  CANCELED: "Cancelado",
};

export default function PlanPage({ searchParams }: PageProps<"/dashboard/plano">) {
  return (
    <>
      <PageHeader
        title="Meu Plano"
        description="Compare os planos e escolha a melhor estrutura de taxas para o seu negócio."
      />
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <PlanContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PlanContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, query] = await Promise.all([getCurrentProducer(), searchParams]);
  const productCount = await prisma.product.count({ where: { producerId: user.id } });
  const demoMode = isMercadoPagoDemoMode();
  const free = PLAN_DETAILS.FREE;
  const pro = PLAN_DETAILS.PRO;

  const statusParam = typeof query.status === "string" ? query.status : undefined;
  const isProActive = user.planType === "PRO" && user.planStatus === "ACTIVE";

  const plans = [
    {
      key: "FREE" as const,
      title: free.label,
      price: "Grátis",
      subtitle: `${free.feeSummary} por venda (split automático)`,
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
      {statusParam === "activated" ? (
        <FormAlert tone="success">
          Plano PRO ativado com sucesso! Suas próximas vendas terão taxa zero da plataforma e
          produtos ilimitados.
        </FormAlert>
      ) : null}

      {statusParam === "subscribed" ? (
        <FormAlert tone="success">
          Assinatura enviada ao Mercado Pago! Assim que o pagamento for confirmado via webhook, seu
          Plano PRO será ativado automaticamente.
        </FormAlert>
      ) : null}

      {statusParam === "canceled" ? (
        <FormAlert tone="success">
          Assinatura cancelada. Sua conta voltou para o Plano FREE.
        </FormAlert>
      ) : null}

      {demoMode ? (
        <Notice tone="info" title="Modo Teste (Demo) ativo para assinaturas">
          Como as chaves reais do Mercado Pago ainda não estão no <code>.env</code>, você pode
          ativar e cancelar o Plano PRO em 1 clique para testar o comportamento de taxas e limites.
        </Notice>
      ) : null}

      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-slate-500">Plano atual</p>
          <div className="flex flex-wrap items-center gap-3">
            <PlanBadge planType={user.planType} />
            <span className="text-sm text-slate-600">Status: {STATUS_LABELS[user.planStatus]}</span>
            {user.mpSubscriptionId ? (
              <span className="font-mono text-xs text-slate-400">
                Assinatura: {user.mpSubscriptionId}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 sm:items-end">
          <p className="text-sm text-slate-600">
            Produtos cadastrados:{" "}
            <strong className="text-slate-900">
              {productCount}
              {user.planType === "FREE" ? ` / ${free.productLimit}` : " (ilimitado)"}
            </strong>
          </p>
          {isProActive ? <CancelSubscriptionButton /> : null}
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {plans.map((plan) => {
          const current = plan.key === user.planType;
          const highlight = plan.key === "PRO";
          return (
            <Card
              key={plan.key}
              className={`flex flex-col p-6 ${
                highlight
                  ? "border-emerald-500/40 bg-[#0F172A] text-white shadow-lg shadow-slate-900/10"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <h2
                  className={`font-display text-lg font-bold ${
                    highlight ? "text-white" : "text-slate-900"
                  }`}
                >
                  {plan.title}
                </h2>
                {current ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      highlight
                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30"
                        : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    }`}
                  >
                    Seu plano
                  </span>
                ) : null}
              </div>
              <p
                className={`mt-4 font-display text-3xl font-extrabold tracking-tight tabular-nums ${
                  highlight ? "text-white" : "text-slate-900"
                }`}
              >
                {plan.price}
              </p>
              <p className={`mt-1 text-sm ${highlight ? "text-emerald-300" : "text-slate-500"}`}>
                {plan.subtitle}
              </p>
              <ul
                className={`mt-6 flex-1 space-y-3 text-sm ${
                  highlight ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-3">
                    <CheckIcon
                      className={`mt-0.5 shrink-0 ${highlight ? "text-emerald-400" : "text-emerald-600"}`}
                      width={18}
                      height={18}
                    />
                    {feature}
                  </li>
                ))}
              </ul>
              {plan.key === "PRO" && !isProActive ? (
                <div className="mt-6">
                  <SubscribeProButton demoMode={demoMode} />
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
