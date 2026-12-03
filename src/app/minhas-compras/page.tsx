import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BoxIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Card, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { DELIVERY_TYPE_LABELS, formatBRL, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Minhas Compras",
};

export default function MyPurchasesPage({ searchParams }: PageProps<"/minhas-compras">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link href="/login" className="text-xs font-semibold text-slate-600 hover:text-indigo-600">
            Sou produtor · Entrar
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <PageHeader
          title="Minhas compras"
          description="Digite o e-mail usado no checkout para acessar seus produtos aprovados."
        />
        <Suspense fallback={<PageSkeleton rows={3} />}>
          <MyPurchasesContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function MyPurchasesContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const email =
    typeof query.email === "string" ? query.email.trim().toLowerCase() : "";

  const orders = email
    ? await prisma.order.findMany({
        where: {
          buyerEmail: email,
          status: "APPROVED",
        },
        orderBy: { createdAt: "desc" },
        include: {
          product: {
            select: {
              title: true,
              coverUrl: true,
              deliveryType: true,
              _count: { select: { contents: true } },
            },
          },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <form method="GET" action="/minhas-compras" className="flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            name="email"
            defaultValue={email}
            required
            placeholder="Digite o e-mail usado na compra (ex.: maria@exemplo.com)"
            className="block w-full flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          />
          <button type="submit" className={buttonStyles.primary}>
            Buscar compras
          </button>
        </form>
      </Card>

      {email ? (
        orders.length === 0 ? (
          <Card className="px-6 py-14 text-center">
            <p className="font-semibold text-slate-900">Nenhuma compra aprovada encontrada</p>
            <p className="mt-1 text-sm text-slate-500">
              Não encontramos pedidos aprovados para <strong>{email}</strong>. Verifique se o
              e-mail foi digitado corretamente.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Encontramos <strong>{orders.length}</strong> compra(s) aprovada(s) para{" "}
              <strong>{email}</strong>:
            </p>
            {orders.map((order) => (
              <Card
                key={order.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-40">
                  {order.product.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={order.product.coverUrl}
                      alt={order.product.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-slate-400">
                      <BoxIcon width={28} height={28} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="truncate font-semibold text-slate-900">{order.product.title}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>{DELIVERY_TYPE_LABELS[order.product.deliveryType]}</span>
                    <span>{order.product._count.contents} conteúdo(s)</span>
                    <span>Pago: {formatBRL(order.amount)}</span>
                    <span>Em {formatDate(order.createdAt)}</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <Link href={`/acesso/${order.accessToken}`} className={buttonStyles.primary}>
                    Acessar produto
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}
