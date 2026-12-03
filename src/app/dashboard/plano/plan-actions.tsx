"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/dashboard";

export function SubscribeProButton({ demoMode }: { demoMode: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubscribe() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/subscriptions/create", { method: "POST" });
      const data = (await res.json().catch(() => null)) as
        | { mode?: "demo" | "real"; initPoint?: string; error?: string }
        | null;

      if (!res.ok || !data) {
        throw new Error(data?.error ?? "Não foi possível iniciar a assinatura.");
      }

      if (data.mode === "real" && data.initPoint) {
        window.location.href = data.initPoint;
        return;
      }

      router.push("/dashboard/plano?status=activated");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao processar assinatura.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleSubscribe}
        disabled={loading}
        className={`${buttonStyles.primary} w-full`}
      >
        {loading
          ? demoMode
            ? "Ativando Plano Pro..."
            : "Redirecionando ao Mercado Pago..."
          : demoMode
            ? "Ativar Plano Pro Demo (R$ 67/mês)"
            : "Assinar Plano Pro (R$ 67/mês)"}
      </button>
      {error ? <p className="text-center text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function CancelSubscriptionButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCancel() {
    if (
      !window.confirm(
        "Deseja cancelar sua assinatura do Plano PRO? Sua conta voltará para o Plano FREE (com taxa via split nas próximas vendas)."
      )
    ) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/subscriptions/cancel", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;

      if (!res.ok) {
        throw new Error(data?.error ?? "Não foi possível cancelar a assinatura.");
      }

      router.push("/dashboard/plano?status=canceled");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao cancelar assinatura.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleCancel}
        disabled={loading}
        className={buttonStyles.danger}
      >
        {loading ? "Cancelando..." : "Cancelar Assinatura"}
      </button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
