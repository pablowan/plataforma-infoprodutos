import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** Gera um slug único global (usado no link público de checkout). */
export async function generateUniqueProductSlug(title: string): Promise<string> {
  const base = slugify(title) || "produto";
  let candidate = base;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const exists = await prisma.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    candidate = `${base}-${randomBytes(3).toString("hex")}`;
  }

  return `${base}-${Date.now().toString(36)}`;
}
