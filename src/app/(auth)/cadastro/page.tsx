import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Criar conta",
};

export default function SignupPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Crie sua conta de produtor
        </h1>
        <p className="text-sm text-slate-600">
          Cadastre seus produtos digitais e comece a vender hoje mesmo.
        </p>
      </div>
      <SignupForm />
    </div>
  );
}
