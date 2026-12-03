import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Criar conta",
};

export default function SignupPage() {
  return (
    <div className="space-y-7">
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Crie sua conta grátis
        </h1>
        <p className="text-sm text-slate-500">
          Comece a vender e entregar seus infoprodutos em poucos minutos.
        </p>
      </div>
      <SignupForm />
    </div>
  );
}
