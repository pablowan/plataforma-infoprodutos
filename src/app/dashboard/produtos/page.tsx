import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CopyCheckoutLink } from "@/components/copy-checkout-link";
import { BoxIcon, PlusIcon } from "@/components/icons";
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
            : `${products.length} produto(s) cadastrado(s).`
        }
        actions={
          canCreate ? (
            <Link href="/dashboard/produtos/novo" className={buttonStyles.primary}>
              <PlusIcon width={18} height={18} />
              Novo produto
            </Link>
          ) : (
            <button type="button" disabled className={buttonStyles.primary} title="Limite do Plano FREE atingido">
              <PlusIcon width={18} height={18} />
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
          <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
            <BoxIcon />
          </span>
          <p className="mt-4 font-semibold text-slate-900">Você ainda não tem produtos</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Crie seu primeiro produto digital, anexe arquivos ou aulas e compartilhe o link de checkout.
          </p>
          <Link href="/dashboard/produtos/novo" className={`${buttonStyles.primary} mt-6`}>
            Criar primeiro produto
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4">
          {products.map((product) => (
            <Card key={product.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-40">
                {product.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.coverUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-slate-400">
                    <BoxIcon width={28} height={28} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/produtos/${product.id}`}
                    className="truncate font-semibold text-slate-900 hover:text-indigo-700"
                  >
                    {product.title}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      product.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {product.active ? "Ativo" : "Inativo"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="font-semibold text-slate-900">{formatBRL(product.price)}</span>
                  <span>{DELIVERY_TYPE_LABELS[product.deliveryType]}</span>
                  <span>{product._count.contents} conteúdo(s)</span>
                  <span>{product._count.orders} pedido(s)</span>
                </div>
                <p className="truncate font-mono text-xs text-slate-400">/checkout/{product.slug}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                <CopyCheckoutLink slug={product.slug} compact />
                <Link
                  href={`/dashboard/produtos/${product.id}`}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                >
                  Editar
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
