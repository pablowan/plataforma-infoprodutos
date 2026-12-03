import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyCheckoutLink } from "@/components/copy-checkout-link";
import { ArrowLeftIcon } from "@/components/icons";
import { Notice, PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { toNumber } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";
import { ProductForm } from "../product-form";
import { ContentManager } from "./content-manager";

export const metadata: Metadata = { title: "Editar Produto" };

export default function EditProductPage({
  params,
  searchParams,
}: PageProps<"/dashboard/produtos/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={4} />}>
      <EditProductContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProductContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query, user] = await Promise.all([params, searchParams, getCurrentProducer()]);

  const product = await prisma.product.findFirst({
    where: { id, producerId: user.id },
    include: {
      contents: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      },
      _count: { select: { orders: true } },
    },
  });

  if (!product) {
    notFound();
  }

  const justCreated = query.criado === "1";

  return (
    <div className="space-y-8">
      <PageHeader
        title={product.title}
        description={`Checkout público: /checkout/${product.slug}`}
        actions={
          <>
            <CopyCheckoutLink slug={product.slug} />
            <Link href="/dashboard/produtos" className={buttonStyles.secondary}>
              <ArrowLeftIcon width={16} height={16} />
              Voltar
            </Link>
          </>
        }
      />

      {justCreated ? (
        <Notice tone="info" title="Produto criado com sucesso!">
          Agora você pode anexar os arquivos, aulas em vídeo ou textos que o comprador receberá logo
          abaixo.
        </Notice>
      ) : null}

      <ProductForm
        product={{
          id: product.id,
          title: product.title,
          description: product.description,
          price: toNumber(product.price),
          coverUrl: product.coverUrl,
          deliveryType: product.deliveryType,
          externalUrl: product.externalUrl,
          active: product.active,
          ordersCount: product._count.orders,
        }}
      />

      <ContentManager
        productId={product.id}
        contents={product.contents.map((item) => ({
          id: item.id,
          title: item.title,
          type: item.type,
          fileUrl: item.fileUrl,
          fileName: item.fileName,
          fileSize: item.fileSize,
          textContent: item.textContent,
          orderIndex: item.orderIndex,
        }))}
      />
    </div>
  );
}
