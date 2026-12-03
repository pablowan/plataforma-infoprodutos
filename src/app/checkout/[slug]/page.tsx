import { CheckCircle2, Lock, Package, ShieldCheck, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { Card, Notice, PageSkeleton } from "@/components/ui/dashboard";
import { DELIVERY_TYPE_LABELS, formatBRL, toNumber } from "@/lib/format";
import { isMercadoPagoDemoMode } from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";
import { CheckoutClient } from "./checkout-client";

export const metadata: Metadata = {
  title: "Checkout Seguro",
};

export default function CheckoutPage({ params }: PageProps<"/checkout/[slug]">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[#F8FAFC]">
      {/* Barra superior de segurança */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
              <Lock size={13} />
              Compra 100% Segura
            </span>
            <Link
              href="/minhas-compras"
              className="text-xs font-semibold text-slate-600 transition hover:text-emerald-600"
            >
              Minhas compras
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<PageSkeleton rows={3} />}>
          <CheckoutContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function CheckoutContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const product = await prisma.product.findFirst({
    where: { slug, active: true },
    include: {
      producer: {
        select: {
          name: true,
          mpUserId: true,
          mpAccessToken: true,
        },
      },
      _count: { select: { contents: true } },
    },
  });

  if (!product) {
    notFound();
  }

  const producerConnected = Boolean(product.producer.mpUserId && product.producer.mpAccessToken);
  const price = toNumber(product.price);
  const demoMode = isMercadoPagoDemoMode();

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Resumo do produto */}
      <section className="space-y-5 lg:col-span-5">
        <Card className="overflow-hidden">
          <div className="relative aspect-video w-full bg-slate-100">
            {product.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.coverUrl}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                <Package size={42} />
              </div>
            )}
          </div>

          <div className="space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
                {DELIVERY_TYPE_LABELS[product.deliveryType]}
              </span>
              <span className="text-slate-500">por {product.producer.name}</span>
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {product.title}
            </h1>

            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total a pagar
                </span>
                <span className="font-display text-3xl font-extrabold tracking-tight tabular-nums text-emerald-600">
                  {formatBRL(price)}
                </span>
              </div>
              <p className="mt-1 text-right text-[11px] text-slate-500">
                Pagamento único · Sem taxas ocultas
              </p>
            </div>

            <ul className="space-y-2.5 pt-1 text-xs font-medium text-slate-600">
              <li className="flex items-center gap-2">
                <Zap size={15} className="shrink-0 text-emerald-600" />
                Liberação imediata logo após aprovação
              </li>
              {product._count.contents > 0 ? (
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                  {product._count.contents} conteúdo(s) exclusivo(s) incluso(s)
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <ShieldCheck size={15} className="shrink-0 text-emerald-600" />
                Processamento seguro via Mercado Pago
              </li>
            </ul>
          </div>
        </Card>

        {/* Selos de confiança */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck size={16} />
            </span>
            <div>
              <p className="font-bold text-slate-900">Compra 100% Segura</p>
              <p className="text-[11px] text-slate-500">Dados criptografados</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <Zap size={16} />
            </span>
            <div>
              <p className="font-bold text-slate-900">Liberação Imediata</p>
              <p className="text-[11px] text-slate-500">Acesso na hora</p>
            </div>
          </div>
        </div>
      </section>

      {/* Formulário de pagamento */}
      <section className="lg:col-span-7">
        {!producerConnected ? (
          <Notice tone="warning" title="Checkout temporariamente indisponível">
            O produtor responsável por este produto ainda não concluiu a conexão com o Mercado
            Pago. Tente novamente mais tarde.
          </Notice>
        ) : (
          <Card className="p-6 sm:p-8">
            <CheckoutClient slug={product.slug} price={price} demoMode={demoMode} />
          </Card>
        )}
      </section>
    </div>
  );
}
