import {
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Package,
  PlayCircle,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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
  title: "Área de Acesso",
};

export default function BuyerAccessPage({ params }: PageProps<"/acesso/[accessToken]">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[#F8FAFC]">
      <header className="border-b border-slate-800 bg-[#0F172A]">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo light />
          <Link
            href="/minhas-compras"
            className="rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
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
  const filesCount = product.contents.filter((c) => c.type === "FILE").length;
  const videosCount = product.contents.filter((c) => c.type === "VIDEO_EMBED").length;
  const textsCount = product.contents.filter((c) => c.type === "TEXT").length;

  return (
    <div className="space-y-8">
      {/* Banner escuro moderno do produto */}
      <div className="overflow-hidden rounded-3xl border border-slate-800 bg-[#0F172A] text-white shadow-xl shadow-slate-900/10">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="relative aspect-video bg-slate-900 md:col-span-4 md:aspect-auto">
            {product.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.coverUrl}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full min-h-44 w-full place-items-center text-slate-600">
                <Package size={40} />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center space-y-4 p-6 sm:p-8 md:col-span-8">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                <CheckCircle2 size={13} />
                Acesso Liberado
              </span>
              <span className="rounded-full bg-slate-800 px-3 py-1 font-medium text-slate-300">
                {DELIVERY_TYPE_LABELS[product.deliveryType]}
              </span>
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {product.title}
              </h1>
              <p className="mt-2 text-sm text-slate-300">
                Olá, <strong className="text-white">{order.buyerName}</strong>! Produzido por{" "}
                <span className="font-medium text-slate-100">{product.producer.name}</span> ·
                Adquirido em {formatDate(order.createdAt)}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-400">
              {filesCount > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <FileText size={14} className="text-emerald-400" />
                  {filesCount} arquivo(s) para download
                </span>
              ) : null}
              {videosCount > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <PlayCircle size={14} className="text-emerald-400" />
                  {videosCount} aula(s) em vídeo
                </span>
              ) : null}
              {textsCount > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen size={14} className="text-emerald-400" />
                  {textsCount} material(is) de leitura
                </span>
              ) : null}
            </div>

            {product.deliveryType === "EXTERNAL_LINK" && product.externalUrl ? (
              <div className="pt-1">
                <a
                  href={product.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonStyles.primary}
                >
                  <ExternalLink size={16} />
                  Acessar link do produto
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Lista de módulos / conteúdos */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Conteúdos do seu produto
            </h2>
            <p className="text-xs text-slate-500">
              {product.contents.length} item(ns) disponível(is) na ordem recomendada pelo produtor.
            </p>
          </div>
          <Link
            href={`/minhas-compras?email=${encodeURIComponent(order.buyerEmail)}`}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
          >
            Ver todas as minhas compras
          </Link>
        </div>

        {product.contents.length === 0 ? (
          <Card className="px-6 py-14 text-center text-sm text-slate-500">
            {product.deliveryType === "EXTERNAL_LINK"
              ? "Utilize o botão acima para acessar o conteúdo externo deste produto."
              : "Este produto ainda não possui arquivos ou aulas cadastrados."}
          </Card>
        ) : (
          <div className="space-y-4">
            {product.contents.map((item, index) => (
              <Card key={item.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-slate-900 text-xs font-bold tabular-nums text-white">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {item.type === "FILE" ? (
                          <FileText size={15} className="shrink-0 text-emerald-600" />
                        ) : item.type === "VIDEO_EMBED" ? (
                          <PlayCircle size={15} className="shrink-0 text-emerald-600" />
                        ) : (
                          <BookOpen size={15} className="shrink-0 text-emerald-600" />
                        )}
                        <h3 className="truncate font-display text-sm font-bold text-slate-900 sm:text-base">
                          {item.title}
                        </h3>
                      </div>
                      {item.type === "FILE" ? (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.fileName ?? "Download"} · {formatBytes(item.fileSize)}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {item.type === "FILE" && item.fileUrl ? (
                    <a
                      href={item.fileUrl}
                      download={item.fileName ?? true}
                      className={buttonStyles.primary}
                    >
                      <Download size={15} />
                      Baixar arquivo
                    </a>
                  ) : null}
                </div>

                {item.type === "VIDEO_EMBED" && item.fileUrl ? (
                  <div className="bg-slate-950/5 p-5">
                    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-950 shadow-sm">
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
                  <div className="px-6 py-5 text-sm leading-relaxed whitespace-pre-line text-slate-700">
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
