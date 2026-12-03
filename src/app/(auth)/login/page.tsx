import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar",
};

export default function LoginPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Bem-vindo de volta
        </h1>
        <p className="text-sm text-slate-600">
          Acesse o painel para gerenciar seus produtos e vendas.
        </p>
      </div>

      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-slate-100" />}>
        <LoginForm />
      </Suspense>

      {process.env.NODE_ENV !== "production" ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-600">
          <p className="mb-1 font-semibold text-slate-700">Contas de teste (seed)</p>
          <p>free@infoprodutos.dev · pro@infoprodutos.dev</p>
          <p>Senha: Demo@123456</p>
        </div>
      ) : null}
    </div>
  );
}
