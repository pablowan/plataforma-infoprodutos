import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  BoxIcon,
  CheckIcon,
  FileIcon,
  LinkIcon,
  TextIcon,
  VideoIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";
import { Card, Notice, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import {
  DELIVERY_TYPE_LABELS,
  ORDER_STATUS_LABELS,
  formatBytes,
  formatDate,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Acesso ao Produto",
};

export default function BuyerAccessPage({ params }: PageProps<"/acesso/[accessToken]">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link
            href="/minhas-compras"
            className="text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            Minhas compras
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<PageSkeleton rows={4} />}>
          <BuyerAccessContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function BuyerAccessContent({
  params,
}: {
  params: Promise<{ accessToken: string }>;
}) {
  const { accessToken } = await params;

  const order = await prisma.order.findUnique({
    where: { accessToken },
    include: {
      product: {
        include: {
          producer: { select: { name: true } },
          contents: {
            orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          },
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  if (order.status !== "APPROVED") {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <Notice
          tone="warning"
          title={`Acesso ainda não liberado (${ORDER_STATUS_LABELS[order.status]})`}
          action={
            <Link href={`/checkout/${order.product.slug}`} className={buttonStyles.primary}>
              Voltar ao checkout
            </Link>
          }
        >
          O conteúdo de <strong>{order.product.title}</strong> será liberado automaticamente assim
          que o pagamento for confirmado.
        </Notice>
      </div>
    );
  }

  const { product } = order;

  return (
    <div className="space-y-8">
      {/* Cabeçalho do produto adquirido */}
      <Card className="overflow-hidden">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="relative aspect-video bg-slate-100 md:col-span-4 md:aspect-auto">
            {product.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.coverUrl}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full min-h-40 w-full place-items-center text-slate-400">
                <BoxIcon width={36} height={36} />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center space-y-3 p-6 md:col-span-8">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                <CheckIcon width={13} height={13} />
                Compra aprovada
              </span>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                {DELIVERY_TYPE_LABELS[product.deliveryType]}
              </span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {product.title}
            </h1>

            <p className="text-sm text-slate-600">
              Olá, <strong>{order.buyerName}</strong>! Seu acesso está liberado. Produzido por{" "}
              <span className="font-medium text-slate-800">{product.producer.name}</span> ·
              Adquirido em {formatDate(order.createdAt)}.
            </p>

            {product.deliveryType === "EXTERNAL_LINK" && product.externalUrl ? (
              <div className="pt-2">
                <a
                  href={product.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonStyles.primary}
                >
                  <LinkIcon width={16} height={16} />
                  Acessar link do produto
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Conteúdos do produto */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Conteúdos disponíveis ({product.contents.length})
          </h2>
          <Link
            href={`/minhas-compras?email=${encodeURIComponent(order.buyerEmail)}`}
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Ver todas as minhas compras
          </Link>
        </div>

        {product.contents.length === 0 ? (
          <Card className="px-6 py-12 text-center text-sm text-slate-500">
            {product.deliveryType === "EXTERNAL_LINK"
              ? "Utilize o botão acima para acessar o conteúdo externo deste produto."
              : "Este produto ainda não possui arquivos ou aulas cadastrados."}
          </Card>
        ) : (
          <div className="space-y-4">
            {product.contents.map((item, index) => (
              <Card key={item.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-indigo-100 text-xs font-semibold text-indigo-700">
                      {index + 1}
                    </span>
                    <div className="flex min-w-0 items-center gap-2">
                      {item.type === "FILE" ? (
                        <FileIcon width={16} height={16} className="shrink-0 text-indigo-600" />
                      ) : item.type === "VIDEO_EMBED" ? (
                        <VideoIcon width={16} height={16} className="shrink-0 text-violet-600" />
                      ) : (
                        <TextIcon width={16} height={16} className="shrink-0 text-amber-600" />
                      )}
                      <h3 className="truncate text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  {item.type === "FILE" && item.fileUrl ? (
                    <a
                      href={item.fileUrl}
                      download={item.fileName ?? true}
                      className={buttonStyles.primary}
                    >
                      Baixar arquivo
                    </a>
                  ) : null}
                </div>

                {item.type === "FILE" ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-slate-600">
                    <span>
                      Arquivo: <strong className="text-slate-900">{item.fileName ?? "Download"}</strong>
                    </span>
                    <span>Tamanho: {formatBytes(item.fileSize)}</span>
                  </div>
                ) : null}

                {item.type === "VIDEO_EMBED" && item.fileUrl ? (
                  <div className="p-5">
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-950">
                      <iframe
                        src={item.fileUrl}
                        title={item.title}
                        className="h-full w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  </div>
                ) : null}

                {item.type === "TEXT" && item.textContent ? (
                  <div className="px-5 py-4 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                    {item.textContent}
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
