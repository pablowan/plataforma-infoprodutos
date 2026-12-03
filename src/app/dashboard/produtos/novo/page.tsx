import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { PageHeader, PageSkeleton, buttonStyles } from "@/components/ui/dashboard";
import { canCreateProduct } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";
import { ProductForm } from "../product-form";
import { UpgradeNotice } from "../upgrade-notice";

export const metadata: Metadata = { title: "Novo Produto" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader
        title="Novo produto"
        description="Configure os detalhes iniciais do seu produto digital."
        actions={
          <Link href="/dashboard/produtos" className={buttonStyles.secondary}>
            <ArrowLeftIcon width={16} height={16} />
            Voltar
          </Link>
        }
      />
      <Suspense fallback={<PageSkeleton rows={2} />}>
        <NewProductGate />
      </Suspense>
    </>
  );
}

async function NewProductGate() {
  const user = await getCurrentProducer();
  const productCount = await prisma.product.count({ where: { producerId: user.id } });

  if (!canCreateProduct(user.planType, productCount)) {
    return <UpgradeNotice />;
  }

  return <ProductForm />;
}
