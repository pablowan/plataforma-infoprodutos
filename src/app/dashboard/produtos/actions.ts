"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { canCreateProduct, FREE_PRODUCT_LIMIT } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { getCurrentProducer } from "@/lib/session";
import { generateUniqueProductSlug } from "@/lib/slug";
import { getStorageKeyFromUrl, storage } from "@/lib/storage";
import { toEmbedUrl } from "@/lib/video";

/* -------------------------------------------------------------------------- */
/*                                   Produtos                                  */
/* -------------------------------------------------------------------------- */

export type ProductFormState = {
  error?: string;
  success?: string;
  fieldErrors?: Partial<
    Record<"title" | "description" | "price" | "deliveryType" | "externalUrl" | "coverUrl", string>
  >;
};

const productSchema = z
  .object({
    title: z.string().trim().min(3, "O título deve ter pelo menos 3 caracteres.").max(120, "Título muito longo."),
    description: z
      .string()
      .trim()
      .min(10, "Descreva o produto com pelo menos 10 caracteres.")
      .max(5000, "Descrição muito longa."),
    price: z.coerce
      .number({ message: "Informe um preço válido." })
      .min(1, "O preço mínimo é R$ 1,00.")
      .max(100000, "O preço máximo é R$ 100.000,00."),
    deliveryType: z.enum(["FILE_DOWNLOAD", "COURSE_AREA", "EXTERNAL_LINK"], {
      message: "Selecione o tipo de entrega.",
    }),
    externalUrl: z.string().trim().optional(),
    coverUrl: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.deliveryType === "EXTERNAL_LINK") {
      let valid = false;
      try {
        valid = new URL(data.externalUrl ?? "").protocol === "https:";
      } catch {
        valid = false;
      }
      if (!valid) {
        ctx.addIssue({
          code: "custom",
          path: ["externalUrl"],
          message: "Informe uma URL https válida para a entrega.",
        });
      }
    }
  });

function normalizePriceInput(raw: FormDataEntryValue | null): string {
  const str = String(raw ?? "").trim().replace(/^R\$\s*/i, "");
  if (str.includes(",")) {
    return str.replace(/\./g, "").replace(",", ".");
  }
  return str;
}

function parseProductForm(formData: FormData) {
  return productSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    price: normalizePriceInput(formData.get("price")),
    deliveryType: formData.get("deliveryType") ?? "",
    externalUrl: formData.get("externalUrl") ?? "",
    coverUrl: formData.get("coverUrl") ?? "",
  });
}

function toFieldErrors(issues: z.core.$ZodIssue[]): ProductFormState["fieldErrors"] {
  const fieldErrors: NonNullable<ProductFormState["fieldErrors"]> = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof typeof fieldErrors;
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

/** Aceita apenas capas enviadas pelo próprio produtor via /api/upload. */
function isOwnedCover(coverUrl: string, userId: string): boolean {
  const key = getStorageKeyFromUrl(coverUrl);
  return Boolean(key && key.startsWith(`producers/${userId}/covers/`));
}

async function deleteStoredFile(url: string | null | undefined, userId: string) {
  const key = getStorageKeyFromUrl(url);
  if (!key || !key.startsWith(`producers/${userId}/`)) return;
  try {
    await storage.delete(key);
  } catch (error) {
    console.error("Falha ao remover arquivo do storage:", error);
  }
}

export async function createProductAction(
  _prev: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const user = await getCurrentProducer();

  const productCount = await prisma.product.count({ where: { producerId: user.id } });
  if (!canCreateProduct(user.planType, productCount)) {
    return {
      error: `Você atingiu o limite de ${FREE_PRODUCT_LIMIT} produtos do Plano FREE. Faça upgrade para o Plano PRO para criar produtos ilimitados.`,
    };
  }

  const parsed = parseProductForm(formData);
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error.issues) };
  }

  const { coverUrl, externalUrl, ...data } = parsed.data;
  if (coverUrl && !isOwnedCover(coverUrl, user.id)) {
    return { fieldErrors: { coverUrl: "Imagem de capa inválida. Envie novamente." } };
  }

  const product = await prisma.product.create({
    data: {
      ...data,
      price: data.price.toFixed(2),
      producerId: user.id,
      slug: await generateUniqueProductSlug(data.title),
      coverUrl: coverUrl || null,
      externalUrl: data.deliveryType === "EXTERNAL_LINK" ? externalUrl || null : null,
    },
    select: { id: true },
  });

  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/produtos/${product.id}?criado=1`);
}

export async function updateProductAction(
  _prev: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const user = await getCurrentProducer();
  const productId = String(formData.get("productId") ?? "");

  const existing = await prisma.product.findFirst({
    where: { id: productId, producerId: user.id },
    select: { id: true, coverUrl: true },
  });
  if (!existing) {
    return { error: "Produto não encontrado." };
  }

  const parsed = parseProductForm(formData);
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error.issues) };
  }

  const { coverUrl, externalUrl, ...data } = parsed.data;
  const nextCover = coverUrl || null;
  if (nextCover && nextCover !== existing.coverUrl && !isOwnedCover(nextCover, user.id)) {
    return { fieldErrors: { coverUrl: "Imagem de capa inválida. Envie novamente." } };
  }

  await prisma.product.update({
    where: { id: existing.id },
    data: {
      ...data,
      price: data.price.toFixed(2),
      coverUrl: nextCover,
      externalUrl: data.deliveryType === "EXTERNAL_LINK" ? externalUrl || null : null,
      active: formData.get("active") === "on",
    },
  });

  if (existing.coverUrl && existing.coverUrl !== nextCover) {
    await deleteStoredFile(existing.coverUrl, user.id);
  }

  revalidatePath("/dashboard", "layout");
  return { success: "Produto atualizado com sucesso." };
}

export async function toggleProductActiveAction(productId: string) {
  const user = await getCurrentProducer();
  const product = await prisma.product.findFirst({
    where: { id: productId, producerId: user.id },
    select: { id: true, active: true },
  });
  if (!product) return { ok: false as const, error: "Produto não encontrado." };

  await prisma.product.update({ where: { id: product.id }, data: { active: !product.active } });
  revalidatePath("/dashboard", "layout");
  return { ok: true as const };
}

export async function deleteProductAction(productId: string) {
  const user = await getCurrentProducer();
  const product = await prisma.product.findFirst({
    where: { id: productId, producerId: user.id },
    include: { contents: { select: { fileUrl: true } }, _count: { select: { orders: true } } },
  });
  if (!product) return { ok: false as const, error: "Produto não encontrado." };

  if (product._count.orders > 0) {
    return {
      ok: false as const,
      error: "Este produto possui vendas registradas e não pode ser excluído. Desative-o para interromper novas vendas.",
    };
  }

  await prisma.product.delete({ where: { id: product.id } });
  await Promise.all([
    deleteStoredFile(product.coverUrl, user.id),
    ...product.contents.map((content) => deleteStoredFile(content.fileUrl, user.id)),
  ]);

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/produtos");
}

/* -------------------------------------------------------------------------- */
/*                                  Conteúdos                                  */
/* -------------------------------------------------------------------------- */

export type ContentActionResult = { ok: true } | { ok: false; error: string };

async function getOwnedProductId(productId: string, userId: string) {
  const product = await prisma.product.findFirst({
    where: { id: productId, producerId: userId },
    select: { id: true },
  });
  return product?.id ?? null;
}

async function nextOrderIndex(productId: string) {
  const last = await prisma.productContent.findFirst({
    where: { productId },
    orderBy: { orderIndex: "desc" },
    select: { orderIndex: true },
  });
  return (last?.orderIndex ?? -1) + 1;
}

const fileContentSchema = z.object({
  title: z.string().trim().min(1).max(160),
  fileUrl: z.string().min(1),
  fileName: z.string().min(1).max(255),
  fileSize: z.number().int().nonnegative(),
});

export async function addFileContentsAction(
  productId: string,
  files: Array<z.infer<typeof fileContentSchema>>
): Promise<ContentActionResult> {
  const user = await getCurrentProducer();
  const ownedId = await getOwnedProductId(productId, user.id);
  if (!ownedId) return { ok: false, error: "Produto não encontrado." };

  const parsed = z.array(fileContentSchema).min(1).max(10).safeParse(files);
  if (!parsed.success) return { ok: false, error: "Dados de arquivo inválidos." };

  const expectedPrefix = `producers/${user.id}/products/${ownedId}/`;
  for (const file of parsed.data) {
    const key = getStorageKeyFromUrl(file.fileUrl);
    if (!key || !key.startsWith(expectedPrefix)) {
      return { ok: false, error: "Arquivo inválido. Faça o upload novamente." };
    }
  }

  let orderIndex = await nextOrderIndex(ownedId);
  await prisma.$transaction(
    parsed.data.map((file) =>
      prisma.productContent.create({
        data: {
          productId: ownedId,
          type: "FILE",
          title: file.title,
          fileUrl: file.fileUrl,
          fileName: file.fileName,
          fileSize: file.fileSize,
          orderIndex: orderIndex++,
        },
      })
    )
  );

  revalidatePath(`/dashboard/produtos/${ownedId}`);
  return { ok: true };
}

export async function addVideoContentAction(
  productId: string,
  input: { title: string; url: string }
): Promise<ContentActionResult> {
  const user = await getCurrentProducer();
  const ownedId = await getOwnedProductId(productId, user.id);
  if (!ownedId) return { ok: false, error: "Produto não encontrado." };

  const title = input.title.trim();
  if (title.length < 2 || title.length > 160) {
    return { ok: false, error: "Informe um título para a aula (2 a 160 caracteres)." };
  }
  const embedUrl = toEmbedUrl(input.url);
  if (!embedUrl) {
    return { ok: false, error: "URL de vídeo inválida. Use um link https do YouTube, Vimeo ou outro player." };
  }

  await prisma.productContent.create({
    data: {
      productId: ownedId,
      type: "VIDEO_EMBED",
      title,
      fileUrl: embedUrl,
      orderIndex: await nextOrderIndex(ownedId),
    },
  });

  revalidatePath(`/dashboard/produtos/${ownedId}`);
  return { ok: true };
}

export async function addTextContentAction(
  productId: string,
  input: { title: string; text: string }
): Promise<ContentActionResult> {
  const user = await getCurrentProducer();
  const ownedId = await getOwnedProductId(productId, user.id);
  if (!ownedId) return { ok: false, error: "Produto não encontrado." };

  const title = input.title.trim();
  const text = input.text.trim();
  if (title.length < 2 || title.length > 160) {
    return { ok: false, error: "Informe um título (2 a 160 caracteres)." };
  }
  if (text.length < 1 || text.length > 20000) {
    return { ok: false, error: "O texto deve ter entre 1 e 20.000 caracteres." };
  }

  await prisma.productContent.create({
    data: {
      productId: ownedId,
      type: "TEXT",
      title,
      textContent: text,
      orderIndex: await nextOrderIndex(ownedId),
    },
  });

  revalidatePath(`/dashboard/produtos/${ownedId}`);
  return { ok: true };
}

export async function moveContentAction(
  productId: string,
  contentId: string,
  direction: "up" | "down"
): Promise<ContentActionResult> {
  const user = await getCurrentProducer();
  const ownedId = await getOwnedProductId(productId, user.id);
  if (!ownedId) return { ok: false, error: "Produto não encontrado." };

  const contents = await prisma.productContent.findMany({
    where: { productId: ownedId },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });

  const index = contents.findIndex((content) => content.id === contentId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || target < 0 || target >= contents.length) {
    return { ok: true };
  }

  const reordered = [...contents];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  // Normaliza a ordem (0..n-1) para evitar índices duplicados.
  await prisma.$transaction(
    reordered.map((content, orderIndex) =>
      prisma.productContent.update({ where: { id: content.id }, data: { orderIndex } })
    )
  );

  revalidatePath(`/dashboard/produtos/${ownedId}`);
  return { ok: true };
}

export async function deleteContentAction(
  productId: string,
  contentId: string
): Promise<ContentActionResult> {
  const user = await getCurrentProducer();
  const ownedId = await getOwnedProductId(productId, user.id);
  if (!ownedId) return { ok: false, error: "Produto não encontrado." };

  const content = await prisma.productContent.findFirst({
    where: { id: contentId, productId: ownedId },
    select: { id: true, type: true, fileUrl: true },
  });
  if (!content) return { ok: false, error: "Conteúdo não encontrado." };

  await prisma.productContent.delete({ where: { id: content.id } });
  if (content.type === "FILE") {
    await deleteStoredFile(content.fileUrl, user.id);
  }

  revalidatePath(`/dashboard/produtos/${ownedId}`);
  return { ok: true };
}
