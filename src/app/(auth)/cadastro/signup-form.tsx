"use client";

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
      <div className="grid gap-5 sm:grid-cols-2">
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
        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? "Criando conta..." : "Criar conta grátis"}
      </button>

      <p className="text-center text-xs text-slate-500">
        Sua conta começa no <strong>Plano FREE</strong>: sem mensalidade, com taxa por venda.
      </p>

      <p className="text-center text-sm text-slate-600">
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Entrar
        </Link>
      </p>
    </form>
  );
}
