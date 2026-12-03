import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar",
};

export default function LoginPage() {
  return (
    <div className="space-y-7">
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Bem-vindo de volta
        </h1>
        <p className="text-sm text-slate-500">
          Acesse seu painel para gerenciar produtos, entregas e vendas.
        </p>
      </div>

      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-slate-100" />}>
        <LoginForm />
      </Suspense>

      {process.env.NODE_ENV !== "production" ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
          <p className="mb-1 font-semibold text-slate-800">Contas de teste (seed)</p>
          <p className="font-mono text-[11px]">free@infoprodutos.dev · pro@infoprodutos.dev</p>
          <p className="mt-0.5 text-slate-500">
            Senha: <code className="font-mono font-semibold text-slate-700">Demo@123456</code>
          </p>
        </div>
      ) : null}
    </div>
  );
}
