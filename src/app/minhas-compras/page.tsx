import { ArrowRight, Package, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { Card, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { DELIVERY_TYPE_LABELS, formatBRL, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Minhas Compras",
};

export default function MyPurchasesPage({ searchParams }: PageProps<"/minhas-compras">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[#F8FAFC]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link
            href="/login"
            className="text-xs font-semibold text-slate-600 transition hover:text-emerald-600"
          >
            Sou produtor · Entrar
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <PageHeader
          title="Minhas compras"
          description="Digite o e-mail utilizado no checkout para acessar seus produtos aprovados."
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
  const email = typeof query.email === "string" ? query.email.trim().toLowerCase() : "";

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
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="email"
              name="email"
              defaultValue={email}
              required
              placeholder="Digite o e-mail usado na compra (ex.: maria@exemplo.com)"
              className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 shadow-xs outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
            />
          </div>
          <button type="submit" className={buttonStyles.primary}>
            Buscar compras
          </button>
        </form>
      </Card>

      {email ? (
        orders.length === 0 ? (
          <Card className="px-6 py-14 text-center">
            <p className="font-display font-bold text-slate-900">
              Nenhuma compra aprovada encontrada
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Não encontramos pedidos aprovados para <strong>{email}</strong>. Verifique se o
              e-mail foi digitado corretamente.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Encontramos <strong className="text-slate-900">{orders.length}</strong> compra(s)
              aprovada(s) para <strong className="text-slate-900">{email}</strong>:
            </p>
            {orders.map((order) => (
              <Card
                key={order.id}
                className="flex flex-col gap-4 p-4 transition hover:border-slate-300 sm:flex-row sm:items-center"
              >
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-44">
                  {order.product.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={order.product.coverUrl}
                      alt={order.product.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-slate-400">
                      <Package size={28} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <p className="truncate font-display text-base font-bold text-slate-900">
                    {order.product.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      {DELIVERY_TYPE_LABELS[order.product.deliveryType]}
                    </span>
                    <span>{order.product._count.contents} conteúdo(s)</span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {formatBRL(order.amount)}
                    </span>
                    <span className="text-slate-400">Em {formatDate(order.createdAt)}</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <Link href={`/acesso/${order.accessToken}`} className={buttonStyles.primary}>
                    Acessar produto
                    <ArrowRight size={15} />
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
