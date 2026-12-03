import {
  ArrowRight,
  Check,
  CreditCard,
  Crown,
  FolderDown,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { SavingsCalculator } from "@/components/savings-calculator";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[#F8FAFC] text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#beneficios" className="transition hover:text-slate-900">
              Recursos
            </a>
            <a href="#planos" className="transition hover:text-slate-900">
              Planos e Taxas
            </a>
            <Link href="/minhas-compras" className="transition hover:text-slate-900">
              Minhas compras
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-slate-700 transition hover:bg-slate-100"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-600"
            >
              Criar Conta Grátis
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-40 h-[420px] bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.14),_transparent_65%)]"
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                <Sparkles size={13} />
                Plataforma completa para infoprodutores brasileiros
              </div>

              <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
                Venda seus produtos digitais sem taxas abusivas.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Comece grátis ou tenha <strong className="text-slate-900">taxa 0% da plataforma</strong>{" "}
                no Plano Pro. Hospede seus arquivos, entregue área de membros automática e receba
                direto na sua conta do Mercado Pago.
              </p>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Link
                  href="/cadastro"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-emerald-500/25 transition hover:bg-emerald-600"
                >
                  Criar Conta Grátis
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
                >
                  Entrar no Painel
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-emerald-600" />
                  Split oficial Mercado Pago
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap size={15} className="text-emerald-600" />
                  Liberação imediata no Pix
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock size={15} className="text-emerald-600" />
                  Sem fidelidade ou multa
                </span>
              </div>
            </div>

            {/* Preview visual de conversão / métricas */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-800 bg-[#0F172A] p-6 text-white shadow-2xl shadow-slate-900/15">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-medium text-slate-400">Faturamento aprovado</p>
                    <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
                      R$ 18.420,00
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                    <Crown size={12} />
                    Plano PRO · 0% taxa
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5">
                    <p className="text-[11px] font-medium text-slate-400">Taxa da plataforma</p>
                    <p className="mt-1 font-display text-lg font-bold tabular-nums text-emerald-400">
                      R$ 0,00
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5">
                    <p className="text-[11px] font-medium text-slate-400">Entrega automática</p>
                    <p className="mt-1 font-display text-lg font-bold tabular-nums text-white">
                      142 alunos
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  {[
                    {
                      title: "Masterclass SaaS Next.js",
                      method: "Pix",
                      amount: "R$ 297,00",
                    },
                    {
                      title: "Guia Produtividade Digital",
                      method: "Cartão",
                      amount: "R$ 49,90",
                    },
                  ].map((sale) => (
                    <div
                      key={sale.title}
                      className="flex items-center justify-between rounded-xl border border-slate-800/90 bg-slate-900/50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-7 place-items-center rounded-lg bg-emerald-500/15 text-emerald-400">
                          <Check size={14} />
                        </span>
                        <div>
                          <p className="font-semibold text-slate-100">{sale.title}</p>
                          <p className="text-[11px] text-slate-400">{sale.method} · Aprovado agora</p>
                        </div>
                      </div>
                      <span className="font-bold tabular-nums text-emerald-400">{sale.amount}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Seção de Benefícios */}
        <section id="beneficios" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Tudo em um só lugar
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Estrutura de alta conversão para escalar suas vendas digitais
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Wallet,
                title: "Recebimento direto no Mercado Pago",
                description:
                  "Conecte sua conta via OAuth oficial. O dinheiro das vendas cai direto na sua conta com split transparente e seguro.",
              },
              {
                icon: FolderDown,
                title: "Entrega imediata e área de membros",
                description:
                  "Hospede PDFs, ZIPs, planilhas, aulas em vídeo e textos ordenados. O comprador acessa imediatamente após a aprovação.",
              },
              {
                icon: CreditCard,
                title: "Checkout transparente Pix e Cartão",
                description:
                  "Página de pagamento rápida e responsiva com QR Code Pix instantâneo, confirmação automática e painel Minhas Compras.",
              },
            ].map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-emerald-200 hover:shadow-md"
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Icon size={22} />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Planos + Calculadora */}
        <section id="planos" className="border-t border-slate-200/80 bg-slate-50/70 py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Monetização justa e transparente
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Comece grátis e migre para taxa 0% quando escalar
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Sem mensalidade para começar. Quando suas vendas crescerem, assine o Plano Pro e
                pare de pagar percentual por venda para a plataforma.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              {/* Plano Start (Grátis) */}
              <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold text-slate-900">Plano Start</h3>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      Grátis para começar
                    </span>
                  </div>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold text-slate-900">
                      R$ 0
                    </span>
                    <span className="text-sm text-slate-500">/mês</span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    Apenas <strong className="text-slate-900">2,99% + R$ 1,00</strong> por venda
                    aprovada (split automático).
                  </p>

                  <ul className="mt-6 space-y-3 text-sm text-slate-600">
                    {[
                      "Até 3 produtos digitais publicados",
                      "Hospedagem nativa de arquivos e área de membros",
                      "Checkout transparente com Pix e Cartão",
                      "Recebimento direto no Mercado Pago",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check size={17} className="mt-0.5 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/cadastro"
                  className="mt-8 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  Criar conta no Plano Start
                </Link>
              </div>

              {/* Plano Pro */}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-emerald-500/40 bg-[#0F172A] p-8 text-white shadow-xl shadow-slate-900/15">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-emerald-500/15 blur-3xl"
                />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <h3 className="inline-flex items-center gap-2 font-display text-xl font-bold text-white">
                      <Crown size={20} className="text-emerald-400" />
                      Plano Pro
                    </h3>
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                      Mais escolhido
                    </span>
                  </div>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold tabular-nums text-white">
                      R$ 67
                    </span>
                    <span className="text-sm text-slate-400">/mês</span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-emerald-300">
                    <strong>0% de taxa da plataforma</strong> em todas as suas vendas.
                  </p>

                  <ul className="mt-6 space-y-3 text-sm text-slate-300">
                    {[
                      "Produtos digitais ilimitados",
                      "Taxa ZERO da plataforma (fique com 100% líquido do split)",
                      "Hospedagem de arquivos, vídeos e área de membros completa",
                      "Relatório financeiro completo e suporte prioritário",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check size={17} className="mt-0.5 shrink-0 text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/cadastro"
                  className="relative mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-500/25 transition hover:bg-emerald-600"
                >
                  Começar e ativar Plano Pro
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* Calculadora Interativa */}
            <SavingsCalculator />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6">
          <Logo />
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link href="/cadastro" className="hover:text-slate-900">
              Criar conta
            </Link>
            <Link href="/login" className="hover:text-slate-900">
              Painel do produtor
            </Link>
            <Link href="/minhas-compras" className="inline-flex items-center gap-1 hover:text-slate-900">
              <QrCode size={13} />
              Minhas compras
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
