import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { resolveMimeType, storage } from "@/lib/storage";

const IMAGE_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_FILES_PER_REQUEST = 10;

/**
 * Upload autenticado de arquivos.
 *
 * FormData:
 * - `file` (um ou mais)
 * - `purpose`: "cover" | "content"
 * - `productId` (opcional; obrigatório para "content") — validado contra o produtor logado
 */
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Envie os arquivos como multipart/form-data." }, { status: 400 });
  }

  const purpose = formData.get("purpose") === "cover" ? "cover" : "content";
  const productId = formData.get("productId");
  const files = formData.getAll("file").filter((entry): entry is File => entry instanceof File);

  if (files.length === 0) {
    return Response.json({ error: "Nenhum arquivo enviado." }, { status: 400 });
  }
  if (files.length > MAX_FILES_PER_REQUEST) {
    return Response.json(
      { error: `Envie no máximo ${MAX_FILES_PER_REQUEST} arquivos por vez.` },
      { status: 400 }
    );
  }

  let folder = `producers/${userId}/covers`;
  if (purpose === "content") {
    if (typeof productId !== "string" || !productId) {
      return Response.json({ error: "Produto não informado." }, { status: 400 });
    }
    const product = await prisma.product.findFirst({
      where: { id: productId, producerId: userId },
      select: { id: true },
    });
    if (!product) {
      return Response.json({ error: "Produto não encontrado." }, { status: 404 });
    }
    folder = `producers/${userId}/products/${product.id}`;
  }

  try {
    const results = [];
    for (const file of files) {
      const mimeType = resolveMimeType(file.name, file.type);
      if (purpose === "cover" && !IMAGE_MIME_TYPES.has(mimeType)) {
        return Response.json(
          { error: "A capa deve ser uma imagem PNG, JPG, WEBP ou GIF." },
          { status: 400 }
        );
      }

      const data = new Uint8Array(await file.arrayBuffer());
      const uploaded = await storage.upload({
        data,
        fileName: file.name,
        mimeType,
        folder,
      });
      results.push({ ...uploaded, originalName: file.name });
    }

    return Response.json({ files: results }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha no upload.";
    return Response.json({ error: message }, { status: 400 });
  }
}
