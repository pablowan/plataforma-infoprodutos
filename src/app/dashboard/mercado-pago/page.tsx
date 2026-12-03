import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckIcon } from "@/components/icons";
import { Card, Notice, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { PLAN_DETAILS } from "@/lib/plans";
import { getCurrentProducer } from "@/lib/session";

export const metadata: Metadata = { title: "Integração Mercado Pago" };

export default function MercadoPagoPage() {
  return (
    <>
      <PageHeader
        title="Integração Mercado Pago"
        description="Receba via Pix e cartão diretamente na sua conta Mercado Pago."
      />
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <MercadoPagoContent />
      </Suspense>
    </>
  );
}

async function MercadoPagoContent() {
  const user = await getCurrentProducer();
  const plan = PLAN_DETAILS[user.planType];

  return (
    <div className="space-y-6">
      {user.isMercadoPagoConnected ? (
        <Notice tone="info" title="Conta Mercado Pago conectada">
          ID da conta: <span className="font-mono">{user.mpUserId}</span>
        </Notice>
      ) : (
        <Notice tone="warning" title="Sua conta ainda não está conectada">
          Conecte o Mercado Pago para liberar o checkout dos seus produtos.
        </Notice>
      )}

      <Card className="p-6">
        <h2 className="font-semibold text-slate-900">Como funciona</h2>
        <ul className="mt-4 space-y-3 text-sm text-slate-600">
          {[
            "Você autoriza a plataforma via OAuth seguro do Mercado Pago (sem compartilhar senha).",
            "Cada venda é creditada diretamente na sua conta Mercado Pago.",
            user.planType === "FREE"
              ? `No ${plan.label}, a taxa da plataforma (${plan.feePercent}%) é retida automaticamente via split de pagamento.`
              : `No ${plan.label}, a taxa da plataforma é zero — você recebe 100% (descontadas apenas as tarifas do Mercado Pago).`,
          ].map((item) => (
            <li key={item} className="flex gap-3">
              <CheckIcon className="mt-0.5 shrink-0 text-emerald-500" width={18} height={18} />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" disabled className={buttonStyles.primary}>
            {user.isMercadoPagoConnected ? "Reconectar conta" : "Conectar Mercado Pago"}
          </button>
          <span className="text-xs text-slate-500">O fluxo OAuth será habilitado na próxima fase.</span>
        </div>
      </Card>
    </div>
  );
}
