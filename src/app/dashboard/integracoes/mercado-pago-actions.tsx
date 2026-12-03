"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { buttonStyles } from "@/components/ui/dashboard";

export function DemoConnectMercadoPagoButton({ isConnected }: { isConnected: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoConnect() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/mercadopago/oauth/demo-connect", { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Não foi possível conectar no modo demo.");
      }
      router.push("/dashboard/integracoes?status=connected");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao conectar conta demo.");
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={handleDemoConnect}
        disabled={loading}
        className={buttonStyles.primary}
      >
        {loading
          ? "Conectando conta demo..."
          : isConnected
            ? "Reconectar Conta Demo (Modo Teste)"
            : "Conectar Conta Demo (Modo Teste)"}
      </button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function DisconnectMercadoPagoButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDisconnect() {
    if (
      !window.confirm(
        "Deseja desconectar sua conta do Mercado Pago? Você não poderá receber novas vendas até reconectar."
      )
    ) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/mercadopago/oauth/disconnect", { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Não foi possível desconectar a conta.");
      }
      router.push("/dashboard/integracoes?status=disconnected");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao desconectar.");
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={handleDisconnect}
        disabled={loading}
        className={buttonStyles.danger}
      >
        {loading ? "Desconectando..." : "Desconectar conta"}
      </button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function CopyRedirectUriButton({ uri }: { uri: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(uri);
    } catch {
      window.prompt("Copie a Redirect URI:", uri);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
        copied
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
      {copied ? "Copiado!" : "Copiar URI"}
    </button>
  );
}
