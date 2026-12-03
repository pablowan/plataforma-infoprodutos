import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <Logo light />
        </div>
        <div className="max-w-md space-y-6">
          <h2 className="text-4xl font-semibold leading-tight">
            Venda e entregue seus produtos digitais em minutos.
          </h2>
          <ul className="space-y-3 text-indigo-100">
            <li>• Hospedagem nativa de PDFs, ZIPs e aulas</li>
            <li>• Área de membros pronta para seus alunos</li>
            <li>• Pix e cartão via Mercado Pago com split automático</li>
          </ul>
        </div>
        <p className="text-sm text-indigo-200">
          Comece grátis no Plano FREE. Faça upgrade para o PRO e zere a taxa da plataforma.
        </p>
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl" />
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
