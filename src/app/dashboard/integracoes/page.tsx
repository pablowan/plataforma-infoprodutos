import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckIcon, LinkIcon } from "@/components/icons";
import { Card, Notice, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { FormAlert } from "@/components/ui/field";
import { formatDate } from "@/lib/format";
import {
  getMercadoPagoRedirectUri,
  isMercadoPagoConfigured,
  isMercadoPagoDemoMode,
} from "@/lib/mercadopago";
import { PLAN_DETAILS } from "@/lib/plans";
import { getCurrentProducer } from "@/lib/session";
import {
  CopyRedirectUriButton,
  DemoConnectMercadoPagoButton,
  DisconnectMercadoPagoButton,
} from "./mercado-pago-actions";

export const metadata: Metadata = { title: "Integrações" };

const ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    "As credenciais do Mercado Pago (MP_CLIENT_ID / MP_CLIENT_SECRET) ainda não foram configuradas no servidor.",
  denied: "A autorização foi cancelada no Mercado Pago. Nenhuma alteração foi salva.",
  invalid_state:
    "Sessão de autorização expirada ou inválida (proteção CSRF). Tente conectar novamente.",
  token_exchange:
    "Não foi possível concluir a troca de tokens com o Mercado Pago. Verifique as credenciais e a Redirect URI.",
};

export default function IntegrationsPage({
  searchParams,
}: PageProps<"/dashboard/integracoes">) {
  return (
    <>
      <PageHeader
        title="Integração Mercado Pago"
        description="Conecte sua conta via OAuth (modelo Marketplace) para receber via Pix e cartão."
      />
      <Suspense fallback={<PageSkeleton rows={3} />}>
        <IntegrationsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function IntegrationsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, query] = await Promise.all([getCurrentProducer(), searchParams]);
  const plan = PLAN_DETAILS[user.planType];
  const configured = isMercadoPagoConfigured();
  const demoMode = isMercadoPagoDemoMode();
  const redirectUri = getMercadoPagoRedirectUri();

  const statusParam = typeof query.status === "string" ? query.status : undefined;
  const errorParam = typeof query.error === "string" ? query.error : undefined;

  return (
    <div className="space-y-6">
      {statusParam === "connected" ? (
        <FormAlert tone="success">
          Conta do Mercado Pago conectada com sucesso! Seus tokens foram armazenados com criptografia.
        </FormAlert>
      ) : null}

      {statusParam === "disconnected" ? (
        <FormAlert tone="success">Conta do Mercado Pago desconectada com sucesso.</FormAlert>
      ) : null}

      {errorParam ? (
        <FormAlert tone="error">
          {ERROR_MESSAGES[errorParam] ?? "Ocorreu um erro ao conectar sua conta do Mercado Pago."}
        </FormAlert>
      ) : null}

      {!configured ? (
        <Notice tone="warning" title="Credenciais do Mercado Pago pendentes no .env">
          Substitua os valores placeholder de <code>MP_CLIENT_ID</code>,{" "}
          <code>MP_CLIENT_SECRET</code> e <code>MP_PLATFORM_ACCESS_TOKEN</code> no arquivo{" "}
          <code>.env</code> com os dados do seu aplicativo no painel do Mercado Pago Developers.
        </Notice>
      ) : null}

      {/* Card principal de status e ações */}
      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={`grid size-11 shrink-0 place-items-center rounded-xl ${
                user.isMercadoPagoConnected
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              <LinkIcon />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-900">Mercado Pago Marketplace</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    user.isMercadoPagoConnected
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {user.isMercadoPagoConnected ? "Conectado" : "Desconectado"}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {user.isMercadoPagoConnected
                  ? "Sua conta está pronta para receber pagamentos com renovação automática de token."
                  : "Conecte sua conta para liberar vendas via Pix e cartão de crédito."}
              </p>
            </div>
          </div>
        </div>

        {user.isMercadoPagoConnected ? (
          <dl className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                ID da conta (mpUserId)
              </dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900">{user.mpUserId}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Expiração do token atual
              </dt>
              <dd className="mt-1 font-medium text-slate-900">
                {user.mpTokenExpiresAt ? formatDate(user.mpTokenExpiresAt) : "Não informada"}
              </dd>
            </div>
          </dl>
        ) : null}

        <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
          {[
            "Autorização via OAuth 2.0 oficial do Mercado Pago (sem compartilhar sua senha).",
            "Tokens armazenados com criptografia AES-256-GCM e renovados automaticamente antes de expirar.",
            user.planType === "FREE"
              ? `No ${plan.label}, a taxa da plataforma (${plan.feeSummary}) é aplicada automaticamente via split.`
              : `No ${plan.label}, a taxa da plataforma é 0% — você recebe o valor integral descontando apenas as tarifas do Mercado Pago.`,
          ].map((item) => (
            <li key={item} className="flex gap-2.5">
              <CheckIcon className="mt-0.5 shrink-0 text-emerald-500" width={18} height={18} />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          {demoMode ? (
            <>
              <DemoConnectMercadoPagoButton isConnected={user.isMercadoPagoConnected} />
              <a href="/api/mercadopago/oauth/connect" className={buttonStyles.secondary}>
                OAuth Real (requer chaves)
              </a>
            </>
          ) : (
            /* Usamos <a> padrão pois o endpoint retorna redirect externo para auth.mercadopago.com */
            <a href="/api/mercadopago/oauth/connect" className={buttonStyles.primary}>
              {user.isMercadoPagoConnected ? "Reconectar Mercado Pago" : "Conectar Mercado Pago"}
            </a>
          )}
          {user.isMercadoPagoConnected ? <DisconnectMercadoPagoButton /> : null}
        </div>
      </Card>

      {/* Card explicativo da Redirect URI */}
      <Card className="p-6">
        <h2 className="font-semibold text-slate-900">
          Configuração no Mercado Pago Developers (Redirect URI)
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          No painel do{" "}
          <a
            href="https://www.mercadopago.com.br/developers/panel/app"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-emerald-600 hover:underline"
          >
            Mercado Pago Developers
          </a>
          , cadastre exatamente a URL abaixo no campo <strong>Redirect URI</strong> da sua
          aplicação Marketplace:
        </p>

        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <code className="break-all font-mono text-xs font-medium text-slate-800 sm:text-sm">
            {redirectUri}
          </code>
          <CopyRedirectUriButton uri={redirectUri} />
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Em produção, atualize <code>MP_REDIRECT_URI</code> no ambiente para o domínio HTTPS da
          plataforma e mantenha o mesmo endereço cadastrado no painel do Mercado Pago.
        </p>
      </Card>
    </div>
  );
}
