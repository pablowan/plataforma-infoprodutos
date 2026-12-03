import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BoxIcon, CheckIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Card, Notice, PageSkeleton } from "@/components/ui/dashboard";
import { DELIVERY_TYPE_LABELS, formatBRL, toNumber } from "@/lib/format";
import { isMercadoPagoDemoMode } from "@/lib/mercadopago";
import { prisma } from "@/lib/prisma";
import { CheckoutClient } from "./checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
};

export default function CheckoutPage({ params }: PageProps<"/checkout/[slug]">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link
            href="/minhas-compras"
            className="text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            Já comprei · Minhas compras
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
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
      <section className="space-y-6 lg:col-span-6">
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
              <div className="grid h-full w-full place-items-center text-slate-400">
                <BoxIcon width={40} height={40} />
              </div>
            )}
          </div>

          <div className="space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                {DELIVERY_TYPE_LABELS[product.deliveryType]}
              </span>
              <span className="text-slate-500">Por {product.producer.name}</span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {product.title}
            </h1>

            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>

            <div className="flex items-baseline justify-between border-t border-slate-100 pt-4">
              <span className="text-sm font-medium text-slate-500">Valor total</span>
              <span className="text-3xl font-bold tracking-tight text-slate-900">
                {formatBRL(price)}
              </span>
            </div>

            <ul className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckIcon width={15} height={15} className="text-emerald-500" />
                Acesso imediato após confirmação do pagamento
              </li>
              {product._count.contents > 0 ? (
                <li className="flex items-center gap-2">
                  <CheckIcon width={15} height={15} className="text-emerald-500" />
                  {product._count.contents} conteúdo(s) exclusivo(s) incluído(s)
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <CheckIcon width={15} height={15} className="text-emerald-500" />
                Pagamento processado com segurança via Mercado Pago
              </li>
            </ul>
          </div>
        </Card>
      </section>

      {/* Formulário de pagamento */}
      <section className="lg:col-span-6">
        {!producerConnected ? (
          <Notice tone="warning" title="Checkout temporariamente indisponível">
            O produtor responsável por este produto ainda não concluiu a conexão com o Mercado
            Pago. Tente novamente mais tarde.
          </Notice>
        ) : (
          <Card className="p-6">
            <CheckoutClient slug={product.slug} price={price} demoMode={demoMode} />
          </Card>
        )}
      </section>
    </div>
  );
}
