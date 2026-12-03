import { Check, Crown, ShieldCheck, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen flex-1 bg-white lg:grid-cols-12">
      {/* Esquerda: formulário limpo */}
      <main className="flex flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-6 lg:px-14 xl:px-20">
        <div>
          <Logo />
        </div>

        <div className="mx-auto my-10 w-full max-w-md">{children}</div>

        <p className="text-xs text-slate-400">
          Ambiente criptografado · Pagamentos via Mercado Pago Marketplace
        </p>
      </main>

      {/* Direita: painel visual escuro com diferenciais */}
      <aside className="relative hidden overflow-hidden bg-[#0F172A] p-12 text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-emerald-400/10 blur-3xl"
        />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
            <Crown size={13} />
            Taxa 0% da plataforma no Plano Pro
          </span>
        </div>

        <div className="relative max-w-lg space-y-8">
          <div className="space-y-3">
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
              Escale seus infoprodutos ficando com mais lucro em cada venda.
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Tudo pronto para vender e-books, planilhas, pacotes ZIP e cursos em vídeo com
              checkout de alta conversão.
            </p>
          </div>

          <ul className="space-y-3.5 text-sm text-slate-300">
            {[
              "Comece grátis no Plano Start (2,99% + R$ 1,00 por venda)",
              "Migre para o Plano Pro (R$ 67/mês) e zere a taxa da plataforma",
              "Entrega imediata de arquivos e área de membros automática",
              "Recebimento direto na sua conta Mercado Pago via OAuth",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-400">
                  <Check size={12} strokeWidth={2.6} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Zap size={17} />
              </span>
              <div>
                <p className="text-xs font-bold text-white">Pix instantâneo</p>
                <p className="text-[11px] text-slate-400">Liberação automática</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <ShieldCheck size={17} />
              </span>
              <div>
                <p className="text-xs font-bold text-white">OAuth seguro</p>
                <p className="text-[11px] text-slate-400">Criptografia AES-256</p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          Comece em menos de 2 minutos · Sem cartão de crédito para criar conta
        </p>
      </aside>
    </div>
  );
}
