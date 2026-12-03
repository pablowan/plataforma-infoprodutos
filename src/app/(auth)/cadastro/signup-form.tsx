"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { signupAction, type AuthFormState } from "@/app/actions/auth";
import { Field, FormAlert } from "@/components/ui/field";

const initialState: AuthFormState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signupAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.error ? <FormAlert>{state.error}</FormAlert> : null}

      <Field
        label="Nome completo"
        name="name"
        autoComplete="name"
        placeholder="Seu nome"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        required
      />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Senha"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          error={state.fieldErrors?.password}
          required
        />
        <Field
          label="Confirmar senha"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Repita a senha"
          error={state.fieldErrors?.confirmPassword}
          required
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? "Criando sua conta..." : "Criar Conta Grátis"}
        <ArrowRight size={16} />
      </button>

      <p className="text-center text-xs text-slate-500">
        Você começa no <strong className="text-slate-700">Plano FREE</strong> (sem mensalidade) e
        pode migrar para o PRO quando quiser.
      </p>

      <p className="text-center text-sm text-slate-600">
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold text-emerald-600 hover:text-emerald-700">
          Entrar no painel
        </Link>
      </p>
    </form>
  );
}
