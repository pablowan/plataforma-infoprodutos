"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { buttonStyles } from "@/components/ui/dashboard";
import { Field, FormAlert } from "@/components/ui/field";
import { formatBRL } from "@/lib/format";

type PaymentMethod = "PIX" | "CREDIT_CARD";

type CheckoutResponse = {
  mode: "demo" | "live";
  orderId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "REFUNDED";
  paymentMethod: PaymentMethod;
  amount: number;
  platformFeeAmount: number;
  accessToken?: string;
  pix?: {
    qrCode: string;
    qrCodeDataUrl?: string;
  };
  error?: string;
};

export function CheckoutClient({
  slug,
  price,
  demoMode,
}: {
  slug: string;
  price: number;
  demoMode: boolean;
}) {
  const router = useRouter();
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("PIX");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<CheckoutResponse | null>(null);

  // Polling automático enquanto o pedido estiver PENDING (Pix ou cartão pendente)
  useEffect(() => {
    if (!pendingOrder || pendingOrder.status !== "PENDING") return;

    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(
          `/api/checkout/status?orderId=${encodeURIComponent(pendingOrder.orderId)}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          status: CheckoutResponse["status"];
          accessToken: string | null;
        };

        if (data.status === "APPROVED" && data.accessToken) {
          router.push(`/acesso/${data.accessToken}`);
        } else if (data.status === "REJECTED") {
          setError("Pagamento recusado. Tente novamente ou escolha outro método.");
          setPendingOrder(null);
        }
      } catch {
        // Ignora erro transitório de rede durante o polling
      }
    };

    const intervalId = window.setInterval(poll, 2500);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [pendingOrder, router]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          buyerName,
          buyerEmail,
          paymentMethod,
        }),
      });

      const data = (await res.json().catch(() => null)) as CheckoutResponse | null;
      if (!res.ok || !data) {
        throw new Error(data?.error ?? "Não foi possível iniciar o pagamento.");
      }

      if (data.status === "APPROVED" && data.accessToken) {
        router.push(`/acesso/${data.accessToken}`);
        return;
      }

      setPendingOrder(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao processar o checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSimulateApprove() {
    if (!pendingOrder) return;
    setError(null);
    setSimulating(true);

    try {
      const res = await fetch("/api/checkout/simulate-approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: pendingOrder.orderId }),
      });

      const data = (await res.json().catch(() => null)) as {
        status?: string;
        accessToken?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.accessToken) {
        throw new Error(data?.error ?? "Não foi possível aprovar o pagamento demo.");
      }

      router.push(`/acesso/${data.accessToken}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao simular aprovação.");
      setSimulating(false);
    }
  }

  async function handleCopyPix() {
    const code = pendingOrder?.pix?.qrCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      window.prompt("Copie o código Pix:", code);
    }
    setCopiedPix(true);
    window.setTimeout(() => setCopiedPix(false), 2000);
  }

  if (pendingOrder) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {pendingOrder.paymentMethod === "PIX"
                ? "Pague com Pix para liberar seu acesso"
                : "Confirme o pagamento no Cartão"}
            </h2>
            <p className="text-xs text-slate-500">
              Pedido <span className="font-mono">{pendingOrder.orderId}</span> · Total{" "}
              <strong>{formatBRL(pendingOrder.amount)}</strong>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
            <span className="size-2 animate-pulse rounded-full bg-amber-500" />
            Aguardando pagamento
          </span>
        </div>

        {error ? <FormAlert tone="error">{error}</FormAlert> : null}

        {pendingOrder.paymentMethod === "PIX" && pendingOrder.pix ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
            {pendingOrder.pix.qrCodeDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pendingOrder.pix.qrCodeDataUrl}
                alt="QR Code Pix"
                className="size-48 rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
              />
            ) : null}

            <div className="w-full space-y-2 text-left">
              <label className="block text-xs font-medium text-slate-600">
                Pix Copia e Cola
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={pendingOrder.pix.qrCode}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    copiedPix
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {copiedPix ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                  {copiedPix ? "Copiado!" : "Copiar"}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Assim que o pagamento for confirmado, você será redirecionado automaticamente para a
              área de acesso do produto.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
            Pedido criado com Cartão de Crédito. Aguardando confirmação da operadora para liberar o
            acesso imediato.
          </div>
        )}

        {pendingOrder.mode === "demo" ? (
          <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
            <div className="flex items-center justify-between text-xs text-indigo-900">
              <span className="font-semibold">Modo Simulação (Demo)</span>
              <span>
                Split da plataforma: <strong>{formatBRL(pendingOrder.platformFeeAmount)}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={handleSimulateApprove}
              disabled={simulating}
              className={`${buttonStyles.primary} w-full`}
            >
              {simulating
                ? "Aprovando e liberando acesso..."
                : "Simular Pagamento Aprovado (Demo)"}
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setPendingOrder(null)}
          className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-700"
        >
          Alterar dados ou método de pagamento
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Finalizar compra</h2>
        <p className="text-xs text-slate-500">
          O acesso ao produto é liberado imediatamente após a aprovação.
        </p>
      </div>

      {demoMode ? (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-900">
          <strong>Modo Demo ativo:</strong> nenhuma cobrança real será feita. Você poderá aprovar o
          pagamento com 1 clique na próxima tela.
        </div>
      ) : null}

      {error ? <FormAlert tone="error">{error}</FormAlert> : null}

      <Field
        label="Seu nome completo"
        name="buyerName"
        autoComplete="name"
        placeholder="Ex.: Maria Oliveira"
        value={buyerName}
        onChange={(event) => setBuyerName(event.target.value)}
        required
      />

      <Field
        label="Seu melhor e-mail"
        name="buyerEmail"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
        hint="Use este e-mail para consultar suas compras em /minhas-compras."
        value={buyerEmail}
        onChange={(event) => setBuyerEmail(event.target.value)}
        required
      />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-700">Forma de pagamento</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              { id: "PIX", title: "Pix", subtitle: "Aprovação imediata" },
              { id: "CREDIT_CARD", title: "Cartão de Crédito", subtitle: "Em até 12x" },
            ] as const
          ).map((option) => {
            const active = paymentMethod === option.id;
            return (
              <label
                key={option.id}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  active
                    ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.id}
                    checked={active}
                    onChange={() => setPaymentMethod(option.id)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-sm font-semibold text-slate-900">{option.title}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{option.subtitle}</p>
              </label>
            );
          })}
        </div>
      </fieldset>

      {paymentMethod === "CREDIT_CARD" ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <Field
            label="Número do cartão"
            name="cardNumber"
            placeholder="0000 0000 0000 0000"
            value={cardNumber}
            onChange={(event) => setCardNumber(event.target.value)}
            required={!demoMode}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Validade"
              name="cardExpiry"
              placeholder="MM/AA"
              value={cardExpiry}
              onChange={(event) => setCardExpiry(event.target.value)}
              required={!demoMode}
            />
            <Field
              label="CVV"
              name="cardCvv"
              placeholder="123"
              value={cardCvv}
              onChange={(event) => setCardCvv(event.target.value)}
              required={!demoMode}
            />
          </div>
          {demoMode ? (
            <p className="text-[11px] text-slate-500">
              No Modo Demo os campos do cartão são apenas ilustrativos.
            </p>
          ) : null}
        </div>
      ) : null}

      <button type="submit" disabled={submitting} className={`${buttonStyles.primary} w-full py-3`}>
        {submitting
          ? "Gerando pagamento..."
          : paymentMethod === "PIX"
            ? `Gerar Pix de ${formatBRL(price)}`
            : `Pagar ${formatBRL(price)}`}
      </button>
    </form>
  );
}
