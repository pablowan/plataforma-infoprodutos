import { ExternalLink, Package, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CopyCheckoutLink } from "@/components/copy-checkout-link";
import { Card, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { DELIVERY_TYPE_LABELS, formatBRL } from "@/lib/format";
import { canCreateProduct, FREE_PRODUCT_LIMIT } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";
import { UpgradeNotice } from "./upgrade-notice";

export const metadata: Metadata = { title: "Meus Produtos" };

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Meus Produtos" description="Gerencie seus produtos digitais." />
          <PageSkeleton rows={3} />
        </>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}

async function ProductsContent() {
  const user = await getCurrentProducer();
  const products = await prisma.product.findMany({
    where: { producerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { contents: true, orders: true } } },
  });

  const canCreate = canCreateProduct(user.planType, products.length);

  return (
    <>
      <PageHeader
        title="Meus Produtos"
        description={
          user.planType === "FREE"
            ? `${products.length} de ${FREE_PRODUCT_LIMIT} produtos usados no Plano FREE.`
            : `${products.length} produto(s) cadastrado(s) no Plano PRO.`
        }
        actions={
          canCreate ? (
            <Link href="/dashboard/produtos/novo" className={buttonStyles.primary}>
              <Plus size={16} strokeWidth={2.3} />
              Novo produto
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className={buttonStyles.primary}
              title="Limite do Plano FREE atingido"
            >
              <Plus size={16} strokeWidth={2.3} />
              Novo produto
            </button>
          )
        }
      />

      {!canCreate ? (
        <div className="mb-6">
          <UpgradeNotice />
        </div>
      ) : null}

      {products.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Package size={24} />
          </span>
          <p className="mt-4 font-display text-base font-bold text-slate-900">
            Você ainda não tem produtos
          </p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Crie seu primeiro produto digital, anexe arquivos ou aulas e compartilhe o link de
            checkout.
          </p>
          <Link href="/dashboard/produtos/novo" className={`${buttonStyles.primary} mt-6`}>
            Criar primeiro produto
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4">
          {products.map((product) => (
            <Card
              key={product.id}
              className="flex flex-col gap-4 p-4 transition hover:border-slate-300/90 sm:flex-row sm:items-center"
            >
              <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-44">
                {product.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.coverUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-slate-400">
                    <Package size={28} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/produtos/${product.id}`}
                    className="truncate font-display text-base font-bold text-slate-900 transition hover:text-emerald-700"
                  >
                    {product.title}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                      product.active
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-slate-100 text-slate-500 ring-slate-200"
                    }`}
                  >
                    {product.active ? "Ativo" : "Inativo"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="font-display text-base font-bold tabular-nums text-emerald-600">
                    {formatBRL(product.price)}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {DELIVERY_TYPE_LABELS[product.deliveryType]}
                  </span>
                  <span className="text-xs text-slate-500">{product._count.contents} conteúdo(s)</span>
                  <span className="text-xs text-slate-500">{product._count.orders} pedido(s)</span>
                </div>

                <Link
                  href={`/checkout/${product.slug}`}
                  target="_blank"
                  className="inline-flex max-w-full items-center gap-1 truncate font-mono text-xs text-slate-400 transition hover:text-emerald-600"
                >
                  /checkout/{product.slug}
                  <ExternalLink size={11} />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                <CopyCheckoutLink slug={product.slug} compact />
                <Link
                  href={`/dashboard/produtos/${product.id}`}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
                >
                  Editar produto
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
