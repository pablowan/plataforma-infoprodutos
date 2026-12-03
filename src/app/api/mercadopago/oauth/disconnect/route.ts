import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      mpUserId: null,
      mpAccessToken: null,
      mpRefreshToken: null,
      mpTokenExpiresAt: null,
    },
  });

  revalidatePath("/dashboard", "layout");
  return Response.json({ ok: true });
}
