import { randomBytes, scryptSync } from "node:crypto";
import {
  ContentType,
  DeliveryType,
  PlanStatus,
  PlanType,
  PrismaClient,
  UserRole,
} from "@prisma/client";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

async function main() {
  const freeProducer = await prisma.user.upsert({
    where: { email: "free@infoprodutos.dev" },
    update: {
      name: "Ana Clara (Produtora Free)",
      role: UserRole.PRODUCER,
      planType: PlanType.FREE,
      planStatus: PlanStatus.ACTIVE,
    },
    create: {
      name: "Ana Clara (Produtora Free)",
      email: "free@infoprodutos.dev",
      passwordHash: hashPassword("Demo@123456"),
      role: UserRole.PRODUCER,
      planType: PlanType.FREE,
      planStatus: PlanStatus.ACTIVE,
    },
  });

  const proProducer = await prisma.user.upsert({
    where: { email: "pro@infoprodutos.dev" },
    update: {
      name: "Carlos Eduardo (Produtor Pro)",
      role: UserRole.PRODUCER,
      planType: PlanType.PRO,
      planStatus: PlanStatus.ACTIVE,
      mpSubscriptionId: "mp_sub_pro_demo_001",
    },
    create: {
      name: "Carlos Eduardo (Produtor Pro)",
      email: "pro@infoprodutos.dev",
      passwordHash: hashPassword("Demo@123456"),
      role: UserRole.PRODUCER,
      planType: PlanType.PRO,
      planStatus: PlanStatus.ACTIVE,
      mpSubscriptionId: "mp_sub_pro_demo_001",
    },
  });

  const freeProduct = await prisma.product.upsert({
    where: { slug: "guia-pratico-produtividade-digital" },
    update: {
      producerId: freeProducer.id,
      title: "Guia Prático de Produtividade Digital",
      description:
        "E-book completo e kit de planilhas práticas para organizar sua rotina de trabalho, projetos e metas semanais.",
      price: "49.90",
      deliveryType: DeliveryType.FILE_DOWNLOAD,
      active: true,
    },
    create: {
      producerId: freeProducer.id,
      title: "Guia Prático de Produtividade Digital",
      slug: "guia-pratico-produtividade-digital",
      description:
        "E-book completo e kit de planilhas práticas para organizar sua rotina de trabalho, projetos e metas semanais.",
      price: "49.90",
      deliveryType: DeliveryType.FILE_DOWNLOAD,
      active: true,
    },
  });

  const proProduct = await prisma.product.upsert({
    where: { slug: "masterclass-arquitetura-saas-nextjs" },
    update: {
      producerId: proProducer.id,
      title: "Masterclass Arquitetura SaaS com Next.js",
      description:
        "Treinamento prático com aulas em vídeo, material complementar em PDF e guias passo a passo para construir SaaS multi-tenant escaláveis.",
      price: "297.00",
      deliveryType: DeliveryType.COURSE_AREA,
      active: true,
    },
    create: {
      producerId: proProducer.id,
      title: "Masterclass Arquitetura SaaS com Next.js",
      slug: "masterclass-arquitetura-saas-nextjs",
      description:
        "Treinamento prático com aulas em vídeo, material complementar em PDF e guias passo a passo para construir SaaS multi-tenant escaláveis.",
      price: "297.00",
      deliveryType: DeliveryType.COURSE_AREA,
      active: true,
    },
  });

  const seedContents = [
    {
      id: "seed-content-free-1",
      productId: freeProduct.id,
      title: "E-book Completo (PDF)",
      type: ContentType.FILE,
      fileUrl: "/uploads/seed/guia-produtividade.pdf",
      fileName: "guia-produtividade.pdf",
      fileSize: 2457600,
      textContent: null,
      orderIndex: 0,
    },
    {
      id: "seed-content-free-2",
      productId: freeProduct.id,
      title: "Kit de Planilhas e Templates (ZIP)",
      type: ContentType.FILE,
      fileUrl: "/uploads/seed/templates-produtividade.zip",
      fileName: "templates-produtividade.zip",
      fileSize: 5242880,
      textContent: null,
      orderIndex: 1,
    },
    {
      id: "seed-content-pro-1",
      productId: proProduct.id,
      title: "Aula 01 — Modelagem Multi-Tenant e Monetização Híbrida",
      type: ContentType.VIDEO_EMBED,
      fileUrl: "https://player.vimeo.com/video/000000001",
      fileName: null,
      fileSize: null,
      textContent: null,
      orderIndex: 0,
    },
    {
      id: "seed-content-pro-2",
      productId: proProduct.id,
      title: "Arquitetura de Referência e Checklist (PDF)",
      type: ContentType.FILE,
      fileUrl: "/uploads/seed/arquitetura-saas-checklist.pdf",
      fileName: "arquitetura-saas-checklist.pdf",
      fileSize: 3145728,
      textContent: null,
      orderIndex: 1,
    },
    {
      id: "seed-content-pro-3",
      productId: proProduct.id,
      title: "Guia de Boas-Vindas e Próximos Passos",
      type: ContentType.TEXT,
      fileUrl: null,
      fileName: null,
      fileSize: null,
      textContent:
        "Bem-vindo à Masterclass! Baixe o checklist da aula 1 e configure seu ambiente local antes do módulo 2.",
      orderIndex: 2,
    },
  ];

  for (const item of seedContents) {
    await prisma.productContent.upsert({
      where: { id: item.id },
      update: {
        productId: item.productId,
        title: item.title,
        type: item.type,
        fileUrl: item.fileUrl,
        fileName: item.fileName,
        fileSize: item.fileSize,
        textContent: item.textContent,
        orderIndex: item.orderIndex,
      },
      create: item,
    });
  }

  console.log("Seed concluído com sucesso:");
  console.log(`- Produtor FREE: ${freeProducer.email} (${freeProducer.id})`);
  console.log(`- Produtor PRO:  ${proProducer.email} (${proProducer.id})`);
  console.log(`- Produto 1:     ${freeProduct.title} (${freeProduct.slug})`);
  console.log(`- Produto 2:     ${proProduct.title} (${proProduct.slug})`);
  console.log(`- Conteúdos:     ${seedContents.length} itens vinculados`);
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
